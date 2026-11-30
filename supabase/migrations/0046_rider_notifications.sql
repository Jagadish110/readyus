-- Localty 0046: three notifications around riders, for the shop and the rider apps.
--   * A rider joins a shop's team with its code      -> the shop: "A rider joined your team"
--   * The rider picks an order up at the shop        -> the shop: "Rider picked up the order"
--   * The shop confirms it received a rider's cash   -> the rider: "The shop received your cash"
-- Each function is its live definition (checked against the database on 2026-11-26) with one notify() added.
-- CREATE OR REPLACE keeps the existing grants. Safe to re-run.

create or replace function public.redeem_delivery_invite(p_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_invite public.delivery_invites;
  v_agent uuid := public.current_agent_id();
begin
  if v_agent is null then
    raise exception 'DELIVERY_PROFILE_REQUIRED';
  end if;

  select * into v_invite
  from public.delivery_invites
  where code = upper(trim(p_code))
  for update;

  if not found then raise exception 'INVITE_NOT_FOUND'; end if;
  if v_invite.used_at is not null then raise exception 'INVITE_ALREADY_USED'; end if;
  if v_invite.expires_at < now() then raise exception 'INVITE_EXPIRED'; end if;

  update public.delivery_invites
    set used_by = v_agent, used_at = now()
    where id = v_invite.id;

  insert into public.delivery_relationships (seller_id, agent_id)
  values (v_invite.seller_id, v_agent)
  on conflict (seller_id, agent_id) do update set active = true, removed_at = null;

  update public.delivery_agents set status = 'approved' where id = v_agent;

  perform public.notify(
    (select user_id from public.sellers where id = v_invite.seller_id), 'seller', 'delivery',
    'A rider joined your team',
    coalesce((select full_name from public.delivery_agents where id = v_agent), 'A rider')
      || ' used your rider code. You can now assign them orders.',
    '/business',
    'rider-joined:' || v_invite.seller_id::text || ':' || v_agent::text);

  return v_invite.seller_id;
end;
$$;

create or replace function public.pickup_delivery(p_order uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer uuid;
  v_seller uuid;
  v_code text;
begin
  update public.delivery_assignments
     set status = 'picked_up', picked_up_at = now()
   where order_id = p_order and agent_id = public.current_agent_id() and status = 'claimed';
  if not found then raise exception 'ASSIGNMENT_NOT_FOUND'; end if;

  update public.orders set status = 'out_for_delivery' where id = p_order
  returning customer_id, seller_id, order_code into v_customer, v_seller, v_code;

  insert into public.order_events (order_id, status, actor_id, actor_role)
  values (p_order, 'out_for_delivery', auth.uid(), 'delivery');

  perform public.notify(v_customer, 'customer', 'delivery', 'Out for delivery',
    'Your order has left the shop.', '/orders/' || p_order::text,
    'out-for-delivery:' || p_order::text);

  perform public.notify(
    (select user_id from public.sellers where id = v_seller), 'seller', 'delivery',
    'Rider picked up the order',
    'Order ' || coalesce(v_code, '') || ' is on its way to the customer.',
    '/business/orders',
    'picked-up:' || p_order::text);
end;
$$;

create or replace function public.confirm_cash_handover(p_agent uuid, p_order uuid default null)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_seller uuid := public.current_seller_id();
  v_count integer;
  v_paise bigint;
begin
  if v_seller is null then raise exception 'SELLER_PROFILE_REQUIRED'; end if;

  with handed as (
    update public.delivery_assignments
       set cash_handed_over_at = now(), cash_handed_over_by = auth.uid()
     where seller_id = v_seller and agent_id = p_agent and status = 'delivered'
       and cash_due_paise > 0 and cash_handed_over_at is null
       and (p_order is null or order_id = p_order)
    returning cash_due_paise
  )
  select count(*)::integer, coalesce(sum(cash_due_paise), 0) into v_count, v_paise from handed;

  if v_count > 0 then
    perform public.notify(
      (select user_id from public.delivery_agents where id = p_agent), 'delivery', 'delivery',
      'The shop received your cash',
      coalesce((select shop_name from public.sellers where id = v_seller), 'The shop')
        || ' confirmed Rs ' || to_char(v_paise / 100.0, 'FM999999990.##')
        || ' from ' || v_count::text || case when v_count = 1 then ' order.' else ' orders.' end,
      '/delivery',
      'cash-received:' || p_agent::text || ':' || extract(epoch from now())::bigint::text);
  end if;

  return v_count;
end;
$$;
