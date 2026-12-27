import Link from 'next/link';

/** The Android app, served from this site (public/download) while Localty is not on Google Play. */
export const APK_URL = '/download/localty.apk';

export function AndroidIcon({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M17.6 9.48 19.44 6.3a.38.38 0 0 0-.14-.52.38.38 0 0 0-.52.14l-1.87 3.23a11.43 11.43 0 0 0-9.82 0L5.22 5.92a.38.38 0 0 0-.66.38L6.4 9.48A10.8 10.8 0 0 0 1 18h22a10.8 10.8 0 0 0-5.4-8.52ZM7 15.25a1.25 1.25 0 1 1 1.25-1.25A1.25 1.25 0 0 1 7 15.25Zm10 0A1.25 1.25 0 1 1 18.25 14 1.25 1.25 0 0 1 17 15.25Z" />
    </svg>
  );
}

function GlobeIcon({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" />
    </svg>
  );
}

const base =
  'inline-flex h-14 items-center gap-3 rounded-xl px-5 text-left transition-[background-color,box-shadow,border-color] active:scale-[0.98]';

/** The two ways in: keep going on the website, or download the Android app. `onPhoto` is for a dark photo background. */
export function GetApp({ className = '', tone = 'brand' }: { className?: string; tone?: 'brand' | 'onPhoto' }) {
  const web =
    tone === 'onPhoto'
      ? 'border border-white/70 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20'
      : 'bg-brand-500 text-white shadow-ember hover:shadow-[0_16px_38px_rgb(255_77_28/0.42)]';
  return (
    <div className={`flex flex-col gap-3 sm:flex-row ${className}`}>
      <Link href="/browse" className={`${base} ${web}`}>
        <GlobeIcon className="size-6 shrink-0" />
        <span className="leading-tight">
          <span className="block font-display text-base font-semibold">Continue on web</span>
          <span className={`block text-xs font-semibold ${tone === 'onPhoto' ? 'text-white/75' : 'text-white/80'}`}>
            No download needed
          </span>
        </span>
      </Link>
      <DownloadApk light={tone === 'onPhoto'} />
    </div>
  );
}

/** Dark "Download APK file" button; also used on its own in the footer. */
export function DownloadApk({ className = '', light = false }: { className?: string; light?: boolean }) {
  const look = light
    ? 'bg-white text-ink-900 shadow-[0_12px_28px_rgb(0_0_0/0.3)] hover:bg-ink-50'
    : 'bg-ink-900 text-white shadow-[0_12px_28px_rgb(28_22_20/0.22)] ring-1 ring-white/25 hover:shadow-[0_16px_34px_rgb(28_22_20/0.3)]';
  return (
    <a
      href={APK_URL}
      download="localty.apk"
      className={`${base} ${look} ${className}`}
    >
      <AndroidIcon className={`size-6 shrink-0 ${light ? 'text-[#34A853]' : 'text-[#3DDC84]'}`} />
      <span className="leading-tight">
        <span className="block font-display text-base font-semibold">Download APK file</span>
      </span>
    </a>
  );
}

/** A one-line app strip for the top of the phone home screen, which has no landing page with the big buttons. */
export function AppStrip({ className = '' }: { className?: string }) {
  return (
    <a
      href={APK_URL}
      download="localty.apk"
      className={`flex items-center gap-3 rounded-2xl bg-ink-900 px-4 py-2.5 text-white active:scale-[0.99] md:hidden ${className}`}
    >
      <AndroidIcon className="size-5 shrink-0 text-[#3DDC84]" />
      <span className="min-w-0 flex-1 text-sm leading-snug">
        <span className="font-semibold">Localty app · APK file</span>
      </span>
      <span className="shrink-0 rounded-full bg-brand-500 px-3 py-1 text-xs font-semibold">Download APK</span>
    </a>
  );
}
