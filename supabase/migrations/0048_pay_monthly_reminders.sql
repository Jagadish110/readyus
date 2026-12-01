-- Localty 0048: reminders for paying the shop plan yourself, one month at a time.
--
-- Shops no longer set up automatic payment. They pay the plan price plus 18% GST (₹500 + ₹90 = ₹590)
-- themselves from the Plan page, and each payment adds one month. So the reminders now:
--   * say "pay" with the amount, never "set up automatic payment";
--   * skip the trial reminder once the first month is already paid;
--   * add a reminder 7, 3 and 1 day before a paid month ends (nothing renews by itself any more).
-- Each reminder links to the Plan page, where "Pay ₹590" opens Cashfree. Older shops that still have
-- an automatic payment are left out of the renewal reminders, as before.
--
-- Only billing_reminders() changes; no table or data changes.

create or replace function public.billing_reminders()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row record;
  v_count integer := 0;
  v_days numeric;
  v_bucket integer;
  v_amount text;
begin
  for v_row in
    select s.*, sel.user_id, public.subscription_state(s) as state,
           public.subscription_access_until(s) as access_until
    from public.subscriptions s
    join public.sellers sel on sel.id = s.seller_id
    where sel.status = 'approved'
  loop
    -- What one month costs, GST included, e.g. ₹590 (keep in step with GST_PERCENT in backend/src/lib/billing.ts).
    v_amount := '₹' || to_char(round(v_row.price_paise * 1.18) / 100, 'FM999999990');

    if coalesce(v_row.mandate_status, '') in ('ACTIVE', 'BANK_APPROVAL_PENDING') then
      -- An automatic payment from before still renews this shop: nothing to remind.
      null;

    elsif v_row.state = 'trialing' and v_row.paid_through is null then
      v_days := extract(epoch from (v_row.trial_ends_at - now())) / 86400;
      v_bucket := case when v_days <= 1 then 1 when v_days <= 3 then 3 when v_days <= 7 then 7 end;
      if v_bucket is not null then
        perform public.notify(v_row.user_id, 'seller', 'system', 'Your free trial is ending',
          'Pay ' || v_amount || ' for your first month to keep your shop visible to customers.',
          '/business/billing', 'trial:' || v_row.seller_id || ':' || v_bucket);
        v_count := v_count + 1;
      end if;

    elsif v_row.state = 'active' and v_row.paid_through is not null then
      v_days := extract(epoch from (v_row.paid_through - now())) / 86400;
      v_bucket := case when v_days <= 1 then 1 when v_days <= 3 then 3 when v_days <= 7 then 7 end;
      if v_bucket is not null then
        perform public.notify(v_row.user_id, 'seller', 'system', 'Your plan ends soon',
          'Pay ' || v_amount || ' for next month to keep your shop visible.',
          '/business/billing', 'renew:' || v_row.seller_id || ':' || v_row.paid_through::date || ':' || v_bucket);
        v_count := v_count + 1;
      end if;

    elsif v_row.state = 'past_due' then
      perform public.notify(v_row.user_id, 'seller', 'system', 'Your plan payment is due',
        'Pay ' || v_amount || ' to keep your shop visible. It will be hidden after the grace period.',
        '/business/billing',
        'pastdue:' || v_row.seller_id || ':' || coalesce(v_row.paid_through, v_row.trial_ends_at)::date);
      v_count := v_count + 1;

    elsif v_row.state = 'suspended' then
      perform public.notify(v_row.user_id, 'seller', 'system', 'Your shop is hidden',
        'Pay ' || v_amount || ' and your shop is visible to customers again.',
        '/business/billing',
        'suspended:' || v_row.seller_id || ':' || v_row.access_until::date);
      v_count := v_count + 1;
    end if;
  end loop;

  return v_count;
end;
$$;

revoke execute on function public.billing_reminders() from public, anon, authenticated;
grant execute on function public.billing_reminders() to service_role;
