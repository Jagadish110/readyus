'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { payPlan, verifyPlanPayment } from '@/lib/payments/checkout';
import { Button } from '@/components/ui/button';

/**
 * Pays one month of the shop's plan through Cashfree, then refreshes the page. Also finishes a payment that came
 * back through Cashfree's return link (?paid=<order>), so a redirect instead of the popup still counts.
 */
export function PayPlanButton({ label }: { label: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null);
  const checked = useRef(false);

  useEffect(() => {
    const orderId = params.get('paid');
    if (!orderId || checked.current) return;
    checked.current = true;
    void verifyPlanPayment(orderId).then((outcome) => {
      if (outcome?.paid) setMessage({ tone: 'ok', text: 'Payment received. Thank you!' });
      router.replace('/business/billing');
      router.refresh();
    });
  }, [params, router]);

  async function run() {
    setBusy(true);
    setMessage(null);
    const result = await payPlan();
    setBusy(false);
    if (result.ok) setMessage({ tone: 'ok', text: 'Payment received. Thank you!' });
    else if (result.error) setMessage({ tone: 'error', text: result.error });
    router.refresh();
  }

  return (
    <div className="grid gap-2">
      <Button type="button" variant="leaf" onClick={run} disabled={busy}>
        {busy ? 'Please wait…' : label}
      </Button>
      {message && (
        <p role={message.tone === 'error' ? 'alert' : 'status'} className={`text-sm font-semibold ${message.tone === 'error' ? 'text-danger' : 'text-[var(--leaf-ink)]'}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}
