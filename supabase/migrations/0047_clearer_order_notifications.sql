-- Localty 0047: clearer order notifications.
--   * Riders no longer see the order code: "Order is ready. Open your dashboard to collect it." The cancelled and
--     reassigned messages to a rider drop the code too.
--   * Customers get a sentence for each step the shop takes ("The shop has started preparing your order.",
--     "Your order is packed and ready..."), and "Delivery partner assigned" says the rider is heading to the shop.
-- Generated from the live definitions on 2026-11-26 with only these texts changed. CREATE OR REPLACE keeps the
-- existing grants. Safe to re-run.

CREATE OR REPLACE FUNCTION public.assign_delivery(p_order uuid, p_agent uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_seller   uuid := public.current_seller_id();
  v_order    public.orders;
  v_agent    public.delivery_agents;
  v_assign   public.delivery_assignments;
  v_previous uuid;
begin
  if v_seller is null then raise exception 'SELLER_PROFILE_REQUIRED'; end if;

  select * into v_order from public.orders where id = p_order and seller_id = v_seller for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;

  -- Only a partner who is on this shop's active team, never someone else's.
  select a.* into v_agent
  from public.delivery_agents a
  where a.id = p_agent
    and a.status = 'approved'
    and exists (
      select 1 from public.delivery_relationships r
      where r.seller_id = v_seller and r.agent_id = a.id and r.active
    );
  if not found then raise exception 'RIDER_NOT_IN_TEAM'; end if;

  select * into v_assign from public.delivery_assignments where order_id = p_order for update;

  if found then
    -- Changing the rider is allowed only until the first rider has the food.
    if v_assign.status <> 'claimed' then raise exception 'ORDER_ALREADY_PICKED_UP'; end if;
    if v_assign.agent_id = p_agent then return; end if;

    v_previous := v_assign.agent_id;
    update public.delivery_assignments
       set agent_id = p_agent, claimed_at = now()
     where id = v_assign.id;

    perform public.notify(
      (select user_id from public.delivery_agents where id = v_previous),
      'delivery', 'delivery', 'Delivery given to someone else',
      'The shop gave this delivery to another rider. You do not need to deliver it.',
      '/delivery', 'unassigned:' || p_order::text || ':' || v_previous::text
    );
  else
    if v_order.status <> 'packed' then raise exception 'ORDER_NOT_READY'; end if;

    insert into public.delivery_assignments (order_id, agent_id, seller_id, cash_due_paise)
    values (p_order, p_agent, v_seller, greatest(v_order.total_paise - v_order.verified_prepaid_paise, 0));

    update public.orders set status = 'assigned' where id = p_order;

    insert into public.order_events (order_id, status, actor_id, actor_role, note)
    values (p_order, 'assigned', auth.uid(), 'seller', 'Delivery partner assigned');

    perform public.notify(v_order.customer_id, 'customer', 'delivery', 'Delivery partner assigned', 'A rider is on the way to the shop to collect your order.', '/orders/' || p_order::text,
      'assigned:' || p_order::text);
  end if;

  perform public.notify(
    v_agent.user_id, 'delivery', 'delivery', 'New delivery for you',
    'Order is ready. Open your dashboard to collect it.',
    '/delivery', 'assigned-rider:' || p_order::text || ':' || p_agent::text
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.seller_cancel_order(p_order uuid, p_reason text DEFAULT ''::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_seller uuid := public.current_seller_id();
  v_order public.orders;
  v_rider uuid;
  v_reason text := coalesce(nullif(trim(p_reason), ''), 'The shop could not complete this order');
begin
  if v_seller is null then raise exception 'SELLER_PROFILE_REQUIRED'; end if;

  select * into v_order from public.orders where id = p_order and seller_id = v_seller for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  -- Before the rider has the food. After pickup the order is the rider's: use a failed delivery.
  -- An order the shop accepted can also be dropped while it waits for the customer's payment.
  if not (
    v_order.status in ('accepted', 'preparing', 'packed', 'assigned')
    or (v_order.status in ('payment_required', 'payment_rejected', 'customer_claimed_paid') and v_order.accepted_at is not null)
  ) then
    raise exception 'ORDER_NOT_CANCELLABLE';
  end if;

  update public.products p
     set stock = p.stock + oi.quantity
    from public.order_items oi
   where oi.order_id = p_order and oi.product_id = p.id;

  update public.orders
     set status = 'cancelled', cancelled_at = now(), cancel_reason = v_reason
   where id = p_order;

  update public.delivery_assignments set status = 'cancelled'
   where order_id = p_order and status = 'claimed'
  returning agent_id into v_rider;

  insert into public.order_events (order_id, status, actor_id, actor_role, note)
  values (p_order, 'cancelled', auth.uid(), 'seller', v_reason);

  perform public.notify(v_order.customer_id, 'customer', 'order', 'The shop cancelled your order',
    v_reason || case when v_order.verified_prepaid_paise > 0 then '. Your payment is being refunded.' else '.' end,
    '/orders/' || p_order::text, 'seller-cancelled:' || p_order::text);

  if v_rider is not null then
    perform public.notify((select user_id from public.delivery_agents where id = v_rider), 'delivery', 'delivery',
      'Delivery cancelled', 'The shop cancelled this delivery. You do not need to collect it.',
      '/delivery', 'rider-cancelled:' || p_order::text);
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION public.seller_set_stage(p_order uuid, p_stage order_status)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_seller uuid := public.current_seller_id();
  v_customer uuid;
begin
  if p_stage not in ('preparing', 'packed') then raise exception 'INVALID_STAGE'; end if;

  update public.orders
     set status = p_stage,
         packed_at = case when p_stage = 'packed' then now() else packed_at end
   where id = p_order and seller_id = v_seller and status in ('accepted', 'preparing')
  returning customer_id into v_customer;

  if not found then raise exception 'ORDER_NOT_FOUND'; end if;

  insert into public.order_events (order_id, status, actor_id, actor_role)
  values (p_order, p_stage, auth.uid(), 'seller');

  perform public.notify(v_customer, 'customer', 'order',
    case when p_stage = 'packed' then 'Order packed' else 'Order being prepared' end,
    case when p_stage = 'packed' then 'Your order is packed and ready. A rider will pick it up soon.'
         else 'The shop has started preparing your order.' end, '/orders/' || p_order::text, p_stage::text || ':' || p_order::text);
end;
$function$;
