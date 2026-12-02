import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage } from '@/components/legal/legal-page';

export const metadata: Metadata = {
  title: 'Delete your account or data',
  description: 'How to delete your Localty account, or just some of your data, and what is deleted and kept.'
};

const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;

/**
 * Public on purpose (no login): Google Play links here from the store listing, and its reviewers must be able to
 * read the steps without an account. Keep the lists in step with anonymize_customer() in the database.
 */
export default function DeleteAccountPage() {
  const contact = SUPPORT_EMAIL ? (
    <a className="font-bold text-[var(--leaf-ink)] underline" href={`mailto:${SUPPORT_EMAIL}?subject=Close my Localty account`}>
      {SUPPORT_EMAIL}
    </a>
  ) : (
    'Localty support'
  );

  return (
    <LegalPage title="Delete your Localty account or data" updated="2 December 2026">
      <section>
        <p>
          This page is for the <strong>Localty</strong> app on Google Play and the website www.localty.in. Both use the same
          account, so deleting it in one place deletes it everywhere.
        </p>
      </section>

      <section>
        <h2>Delete your whole account</h2>
        <p className="mt-2 font-bold">In the Localty app</p>
        <ul className="mt-1">
          <li>Open the app and log in.</li>
          <li>Tap <strong>Profile</strong> (or Account) at the bottom.</li>
          <li>Scroll down and tap <strong>Delete my account</strong>, then confirm.</li>
        </ul>
        <p className="mt-3 font-bold">On the website</p>
        <ul className="mt-1">
          <li>
            Log in at <Link className="font-bold text-[var(--leaf-ink)] underline" href="/account">www.localty.in/account</Link>.
          </li>
          <li>Under <strong>Your data</strong>, choose <strong>Delete my account</strong> and confirm.</li>
        </ul>
        <p className="mt-3">
          Your account is deleted straight away. You cannot delete it while an order is still on its way, or while a refund to
          you is still being processed; finish those first, then try again.
        </p>
      </section>

      <section>
        <h2>What is deleted</h2>
        <ul>
          <li>Your name, phone number and email address</li>
          <li>Your saved delivery addresses</li>
          <li>Your cart, favourite shops and favourite dishes</li>
          <li>Your ratings and reviews, and any order problems you reported</li>
          <li>Your notifications and the alert settings on your devices</li>
          <li>Your login, so the account cannot be used again</li>
        </ul>
      </section>

      <section>
        <h2>What is kept, and why</h2>
        <ul>
          <li>
            <strong>Past orders</strong> (what was ordered, from which shop, the amount and the date), because shops and payment
            records need them. They no longer say who you are: the delivery address is cut down to the town and pincode, the
            location to about one kilometre, and any note you wrote is removed.
          </li>
          <li>A record that an account was deleted, without your details.</li>
        </ul>
        <p className="mt-2">Nothing is kept that identifies you, and there is no waiting period before deletion.</p>
      </section>

      <section>
        <h2>Delete some of your data and keep your account</h2>
        <ul>
          <li><strong>Saved addresses:</strong> remove any address from Saved addresses in the app or on the website.</li>
          <li><strong>Favourites:</strong> tap the heart again on a shop to remove it from your favourites.</li>
          <li><strong>Cart:</strong> remove items, or empty your cart.</li>
          <li>
            <strong>Location, camera, photos and notifications:</strong> turn any of these off for Localty in your phone&rsquo;s
            settings at any time. The app keeps working; you choose a place by hand instead.
          </li>
          <li>
            <strong>A copy of your data:</strong> on the website, in Your account, choose Download my data.
          </li>
        </ul>
      </section>

      <section>
        <h2>Shop owners and delivery partners</h2>
        <p>
          A shop or delivery account is closed on request, because open orders, cash and payouts must be settled first.
        </p>
        <p className="mt-3 font-bold">Shop owners</p>
        <ul className="mt-1">
          <li>
            <strong>In the app:</strong> switch to Seller mode, open the <strong>Account</strong> tab, tap{' '}
            <strong>Close my account</strong>, then <strong>Request closure</strong>.
          </li>
          <li>
            <strong>On the website:</strong> log in to your{' '}
            <Link className="font-bold text-[var(--leaf-ink)] underline" href="/business/account">seller dashboard</Link>, open the{' '}
            <strong>Account</strong> tab, choose <strong>Delete my account</strong>, then <strong>Request closure</strong>.
          </li>
        </ul>
        <p className="mt-3 font-bold">Delivery partners</p>
        <ul className="mt-1">
          <li>
            <strong>In the app:</strong> switch to Rider mode, open the <strong>Account</strong> tab, tap{' '}
            <strong>Close my account</strong>, then <strong>Request closure</strong>.
          </li>
          <li>
            <strong>On the website:</strong> log in to the{' '}
            <Link className="font-bold text-[var(--leaf-ink)] underline" href="/delivery/account">delivery area</Link>, tap{' '}
            <strong>Account</strong> at the top, choose <strong>Delete my account</strong>, then <strong>Request closure</strong>.
          </li>
        </ul>
        <p className="mt-3 font-bold">What happens next</p>
        <ul className="mt-1">
          <li>Your shop is hidden from customers straight away, and a delivery partner stops getting new deliveries.</li>
          <li>
            Within 7 days we settle anything still open and close the account, deleting the personal details listed above
            plus your payout account and shop documents. The shop and its past orders stay, without your details.
          </li>
          <li>Questions? Write to {contact}.</li>
        </ul>
      </section>

      <section>
        <p>
          More about how we use your data is in our{' '}
          <Link className="font-bold text-[var(--leaf-ink)] underline" href="/legal/privacy">
            privacy policy
          </Link>
          .
        </p>
      </section>
    </LegalPage>
  );
}
