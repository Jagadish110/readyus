-- Localty 0050: a customer can cancel only until the shop accepts the order.
--
-- Before this, cancel_order() still allowed it in 'accepted', after the shop had said yes. It now also checks
-- accepted_at, because an accepted order can go back to 'payment_required' or 'payment_rejected' while the
-- customer pays (0040), and that is not a new, unanswered order. The row is locked first, so when the shop
-- accepts and the customer cancels at the same moment, whichever comes first wins.
--
-- The shop's own seller_cancel_order() is unchanged. Only cancel_order() changes; no table or data changes.

create or replace function public.cancel_order(p_order uuid, p_reason text default '')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = p_order and customer_id = auth.uid() for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;

  if v_order.accepted_at is not null
     or v_order.status not in ('pending', 'payment_required', 'payment_rejected') then
    raise exception 'ORDER_NOT_CANCELLABLE';
  end if;

  update public.products p
     set stock = p.stock + oi.quantity
    from public.order_items oi
   where oi.order_id = p_order and oi.product_id = p.id;

  update public.orders
     set status = 'cancelled_by_customer', cancelled_at = now(), cancel_reason = p_reason
   where id = p_order;

  insert into public.order_events (order_id, status, actor_id, actor_role, note)
  values (p_order, 'cancelled_by_customer', auth.uid(), 'customer', p_reason);

  perform public.notify(
    (select user_id from public.sellers where id = v_order.seller_id),
    'seller', 'order', 'Order cancelled', 'The customer cancelled this order.',
    '/business/orders/' || p_order::text, 'cancelled:' || p_order::text);
end;
$$;

revoke execute on function public.cancel_order(uuid, text) from public, anon;
grant execute on function public.cancel_order(uuid, text) to authenticated;
