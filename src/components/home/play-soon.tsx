/**
 * "Coming soon on Google Play" pill, shown while the Android app is in closed testing.
 * Not a link yet: swap it for a link to https://play.google.com/store/apps/details?id=in.localty.app once the app is live.
 * Shows the Google Play mark; Google's official badge artwork is meant for apps already live on Play.
 */
export function PlaySoon({ className = '' }: { className?: string }) {
  return (
    <div
      className={`inline-flex items-center gap-3 rounded-2xl bg-ink-900 py-2.5 pr-5 pl-3.5 text-white shadow-[0_12px_28px_rgb(28_22_20/0.22)] ring-1 ring-white/10 ${className}`}
    >
      {/* The four-colour Google Play mark. */}
      <svg aria-hidden viewBox="0 0 24 24" className="size-7 shrink-0" strokeLinejoin="round">
        <path d="M4 2 13 12 4 22Z" fill="#4285F4" stroke="#4285F4" strokeWidth=".6" />
        <path d="M4 2 16.5 9.35 13 12Z" fill="#34A853" stroke="#34A853" strokeWidth=".6" />
        <path d="M4 22 13 12 16.5 14.65Z" fill="#EA4335" stroke="#EA4335" strokeWidth=".6" />
        <path d="M16.5 9.35 21 12 16.5 14.65 13 12Z" fill="#FBBC04" stroke="#FBBC04" strokeWidth=".6" />
      </svg>
      <span className="leading-tight">
        <span className="block text-[0.68rem] font-bold tracking-[0.12em] text-white/70 uppercase">Coming soon on</span>
        <span className="block font-display text-lg font-extrabold tracking-[-0.02em]">Google Play</span>
      </span>
    </div>
  );
}
