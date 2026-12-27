'use client';

import { useState } from 'react';

/**
 * A labelled text box for the sign-in screens: 56px tall (48px on phones, so a whole login fits one screen) and 16px text, so phones do not zoom in on focus.
 * A password box gets an eye button that shows what was typed.
 */
export function Field({
  label,
  value,
  onChange,
  type,
  ...props
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>) {
  const [shown, setShown] = useState(false);
  const password = type === 'password';

  return (
    <label className="grid gap-1.5">
      <span className="text-[0.82rem] font-bold">{label}</span>
      <span className="relative block">
        <input
          {...props}
          type={password && shown ? 'text' : type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={
            'h-14 max-sm:h-12 w-full rounded-[18px] border-[1.5px] border-[var(--line)] bg-[var(--surface)] px-4 text-base outline-none transition-all placeholder:text-ink-400 focus:border-leaf-500 focus:ring-4 focus:ring-leaf-500/20 disabled:opacity-60 ' +
            (password ? 'pr-14' : '')
          }
        />
        {password && (
          <button
            type="button"
            onClick={() => setShown((current) => !current)}
            aria-label={shown ? 'Hide password' : 'Show password'}
            aria-pressed={shown}
            className="absolute inset-y-0 right-1.5 my-auto grid size-11 place-items-center rounded-full text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            <EyeIcon off={shown} />
          </button>
        )}
      </span>
    </label>
  );
}

function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="size-6" aria-hidden>
      <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  );
}
