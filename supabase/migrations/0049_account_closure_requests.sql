-- Localty 0049: shop owners and delivery partners can ask to close their account themselves.
--
-- Customers delete their own account at once (anonymize_customer). A shop owner or delivery partner could not:
-- open orders, cash still with riders and payouts must be settled first, so the app only said "contact us". Google
-- Play needs every user to be able to ask for deletion from inside the app, so now:
--   * request_account_closure: the owner or rider asks from the app or website. Their shop is hidden from
--     customers and stops taking orders at once (the same suspension the admin uses), a rider stops getting new
--     deliveries, and every admin is alerted.
--   * complete_account_closure: an admin finishes it once nothing is open. It refuses while the shop has an open
--     order or unsettled rider cash, or the rider has a delivery or cash in hand. Then the person's details are
--     erased exactly as a customer deletion does, plus the shop owner's and rider's own details, payout account
--     and documents. The shop row and past orders stay (orders point at them), without anything personal.
--   * erase_personal_data: the customer-side erase, moved out of anonymize_customer so both use the same steps.
--     anonymize_customer keeps its checks and behaves exactly as before.

create table public.account_closure_requests (
  user_id      uuid primary key,
  kinds        text[] not null,               -- 'shop' and/or 'rider'
  reason       text not null default '' check (char_length(reason) <= 500),
  requested_at timestamptz not null default now(),
  completed_at timestamptz,
  completed_by uuid
);

alter table public.account_closure_requests enable row level security;
revoke all on public.account_closure_requests from anon, authenticated;
grant all on public.account_closure_requests to service_role;

-- ---------- The erase both deletions share ----------

create or replace function public.erase_personal_data(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Keep the order; keep only the town and pincode of where it went, and a point precise to about a kilometre.
  update public.orders
     set delivery_address = jsonb_build_object('city', delivery_address -> 'city', 'pincode', delivery_address -> 'pincode'),
         delivery_location = st_setsrid(st_snaptogrid(delivery_location::geometry, 0.01), 4326)::geography,
         customer_note = ''
   where customer_id = p_user;

  delete from public.addresses where user_id = p_user;
  delete from public.cart_items where user_id = p_user;
  delete from public.favourite_sellers where user_id = p_user;
  delete from public.favourite_products where user_id = p_user;
  delete from public.notifications where user_id = p_user;
  delete from public.push_subscriptions where user_id = p_user;
  delete from public.reviews where author_id = p_user;
  delete from public.order_issues where reporter_id = p_user;

  update public.profiles
     set full_name = 'Deleted user', phone = null, email = null, avatar_url = null, status = 'disabled'
   where id = p_user;
  delete from public.user_roles where user_id = p_user and role <> 'customer';
end;
$$;

revoke execute on function public.erase_personal_data(uuid) from public, anon, authenticated;
grant execute on function public.erase_personal_data(uuid) to service_role;

-- Same checks and result as before; the erase itself now lives in erase_personal_data.
create or replace function public.anonymize_customer(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (select 1 from public.sellers where user_id = p_user) then raise exception 'HAS_SHOP'; end if;
  if exists (select 1 from public.delivery_agents where user_id = p_user) then raise exception 'HAS_DELIVERY_PROFILE'; end if;
  if exists (
    select 1 from public.orders
    where customer_id = p_user
      and status not in ('delivered', 'rejected', 'cancelled_by_customer', 'cancelled', 'timed_out', 'delivery_failed')
  ) then
    raise exception 'ACTIVE_ORDERS';
  end if;
  -- Money still on its way back must finish first, or the refund job would have nobody to tell.
  if exists (
    select 1 from public.orders
    where customer_id = p_user and refund_target_paise > refunded_paise
      and status in ('delivered', 'delivery_failed')
  ) then
    raise exception 'REFUND_PENDING';
  end if;

  perform public.erase_personal_data(p_user);

  insert into public.audit_logs (actor_id, action, entity, entity_id, data)
  values (null, 'account.erased', 'profile', p_user::text, '{}'::jsonb);
end;
$$;

revoke execute on function public.anonymize_customer(uuid) from public, anon, authenticated;
grant execute on function public.anonymize_customer(uuid) to service_role;

-- ---------- Asking ----------

create or replace function public.request_account_closure(p_user uuid, p_reason text default '')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_kinds text[] := '{}';
  v_shop text;
  v_who text;
  v_at timestamptz;
begin
  select shop_name into v_shop from public.sellers where user_id = p_user;
  if found then v_kinds := array_append(v_kinds, 'shop'); end if;
  if exists (select 1 from public.delivery_agents where user_id = p_user) then v_kinds := array_append(v_kinds, 'rider'); end if;
  if cardinality(v_kinds) = 0 then raise exception 'NOTHING_TO_CLOSE'; end if;

  insert into public.account_closure_requests (user_id, kinds, reason)
  values (p_user, v_kinds, left(trim(coalesce(p_reason, '')), 500))
  on conflict (user_id) do update
     set kinds = excluded.kinds,
         reason = case when excluded.reason <> '' then excluded.reason else account_closure_requests.reason end,
         requested_at = case when account_closure_requests.completed_at is null
                             then account_closure_requests.requested_at else now() end,
         completed_at = null,
         completed_by = null
  returning requested_at into v_at;

  -- Customers stop seeing the shop and it takes no new orders; orders already placed carry on.
  update public.sellers
     set suspended_at = coalesce(suspended_at, now()),
         suspended_reason = 'Closing at the owner''s request',
         business_open = false
   where user_id = p_user;
  -- A rider stops getting new deliveries; one already in hand carries on.
  update public.delivery_agents set available = false where user_id = p_user;

  select coalesce(nullif(v_shop, ''), nullif(full_name, ''), 'A user') into v_who from public.profiles where id = p_user;

  perform public.notify(r.user_id, 'admin', 'system', 'Account closure requested',
    coalesce(v_who, 'A user') || ' asked to close their ' || array_to_string(v_kinds, ' and ') || ' account.',
    '/admin/closures', 'closure:' || p_user::text || ':' || r.user_id::text || ':' || v_at::date)
  from public.user_roles r
  where r.role = 'admin';

  insert into public.audit_logs (actor_id, action, entity, entity_id, data)
  values (p_user, 'account.closure_requested', 'profile', p_user::text, jsonb_build_object('kinds', v_kinds));

  return jsonb_build_object('requested_at', v_at, 'kinds', v_kinds);
end;
$$;

revoke execute on function public.request_account_closure(uuid, text) from public, anon, authenticated;
grant execute on function public.request_account_closure(uuid, text) to service_role;

-- ---------- Finishing (admin) ----------

create or replace function public.complete_account_closure(p_user uuid, p_admin uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.account_closure_requests where user_id = p_user and completed_at is null) then
    raise exception 'NO_OPEN_REQUEST';
  end if;

  -- Nothing may be left half done for a customer, a rider or the shop.
  if exists (
    select 1 from public.orders o join public.sellers s on s.id = o.seller_id
    where s.user_id = p_user
      and o.status not in ('delivered', 'rejected', 'cancelled_by_customer', 'cancelled', 'timed_out', 'delivery_failed')
  ) then
    raise exception 'SHOP_HAS_OPEN_ORDERS';
  end if;
  if exists (
    select 1 from public.delivery_assignments da join public.sellers s on s.id = da.seller_id
    where s.user_id = p_user and da.status = 'delivered' and da.cash_due_paise > 0 and da.cash_handed_over_at is null
  ) then
    raise exception 'SHOP_CASH_WITH_RIDERS';
  end if;
  if exists (
    select 1 from public.delivery_assignments da join public.delivery_agents a on a.id = da.agent_id
    where a.user_id = p_user and da.status in ('claimed', 'picked_up')
  ) then
    raise exception 'RIDER_HAS_ACTIVE_DELIVERY';
  end if;
  if exists (
    select 1 from public.delivery_assignments da join public.delivery_agents a on a.id = da.agent_id
    where a.user_id = p_user and da.status = 'delivered' and da.cash_due_paise > 0 and da.cash_handed_over_at is null
  ) then
    raise exception 'RIDER_HOLDS_CASH';
  end if;
  if exists (
    select 1 from public.orders
    where customer_id = p_user
      and status not in ('delivered', 'rejected', 'cancelled_by_customer', 'cancelled', 'timed_out', 'delivery_failed')
  ) then
    raise exception 'ACTIVE_ORDERS';
  end if;

  -- The shop stays (its orders point at it) but closed for good and without the owner's details.
  update public.sellers
     set owner_name = 'Closed', phone = '', upi_id = '', upi_qr_url = null,
         business_open = false,
         suspended_at = coalesce(suspended_at, now()),
         suspended_reason = 'Closed at the owner''s request'
   where user_id = p_user;
  delete from public.seller_payout_accounts
   where seller_id in (select id from public.sellers where user_id = p_user);
  delete from public.seller_documents
   where seller_id in (select id from public.sellers where user_id = p_user);

  update public.delivery_agents
     set full_name = 'Deleted rider', phone = '', available = false, location = null,
         status = 'rejected'::approval_status
   where user_id = p_user;

  perform public.erase_personal_data(p_user);

  update public.account_closure_requests set completed_at = now(), completed_by = p_admin where user_id = p_user;

  insert into public.audit_logs (actor_id, action, entity, entity_id, data)
  values (p_admin, 'account.closed', 'profile', p_user::text, '{}'::jsonb);
end;
$$;

revoke execute on function public.complete_account_closure(uuid, uuid) from public, anon, authenticated;
grant execute on function public.complete_account_closure(uuid, uuid) to service_role;
