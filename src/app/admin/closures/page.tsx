import type { Metadata } from 'next';
import { Eyebrow } from '@/components/ui/card';
import { ClosuresList } from '@/components/admin/closures-list';

export const metadata: Metadata = { title: 'Closures' };

export default function ClosuresPage() {
  return (
    <div className="mx-auto grid max-w-3xl gap-6 px-4 py-8 sm:py-12">
      <div className="animate-rise">
        <Eyebrow>Admin</Eyebrow>
        <h1 className="mt-2 font-display text-[clamp(1.6rem,3.5vw,2.1rem)] font-extrabold tracking-[-0.04em]">Account closures</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Shop owners and delivery partners who asked to close their account. Their shop is already hidden and they get no
          new deliveries. Close each one within 7 days, once nothing is open.
        </p>
      </div>
      <ClosuresList />
    </div>
  );
}
