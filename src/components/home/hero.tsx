import type * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { GetApp } from '@/components/home/get-app';
import { PinIcon, SearchIcon, StoreIcon, WalletIcon, ShieldIcon, BikeIcon } from '@/components/shell/icons';

const sample = (name: string) => `/food/sample/${name}.jpg`;

const DISHES = [
  { name: 'Biryani', photo: sample('biryani') },
  { name: 'Dosa', photo: sample('dosa') },
  { name: 'Idli', photo: sample('idli') },
  { name: 'Kebabs', photo: sample('kebab') },
  { name: 'Fried chicken', photo: sample('fried-chicken') },
  { name: 'Pizza', photo: sample('pizza') },
  { name: 'Burgers', photo: sample('burger') },
  { name: 'Sweets', photo: sample('sweet') }
];

const ESSENTIALS = [
  { name: 'Rice', photo: sample('rice') },
  { name: 'Atta', photo: sample('atta') },
  { name: 'Dal', photo: sample('dal') },
  { name: 'Oil', photo: sample('oil') },
  { name: 'Milk', photo: sample('milk') },
  { name: 'Eggs', photo: sample('eggs') },
  { name: 'Vegetables', photo: sample('tomatoes') },
  { name: 'Soap', photo: sample('soap') }
];

// Searches people run most, linked straight to results.
const POPULAR = ['Biryani', 'Dosa', 'Pizza', 'Milk', 'Rice'];

// What Localty stands for, shown up front. Each holds for every order.
const PROMISES = [
  { icon: WalletIcon, title: 'No platform fee', body: 'You pay the shop, nothing extra', tone: 'bg-emerald-600' },
  { icon: StoreIcon, title: 'Counter prices', body: 'Same price as at the shop', tone: 'bg-sky-600' },
  { icon: ShieldIcon, title: 'Zero commission', body: 'Shops keep every rupee', tone: 'bg-violet-600' },
  { icon: BikeIcon, title: 'Shops near you', body: 'Kitchens and kiranas a few km away', tone: 'bg-amber-500' }
];

export function Hero() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-brand-500 text-white">
        <div aria-hidden className="hero-blob pointer-events-none absolute -top-32 -left-24 -z-10 size-[28rem] rounded-full bg-[radial-gradient(circle,rgb(255_210_120/0.45),transparent_65%)]" />
        <div aria-hidden className="hero-blob pointer-events-none absolute -right-24 -bottom-40 -z-10 size-[32rem] rounded-full bg-[radial-gradient(circle,rgb(255_255_255/0.22),transparent_65%)] [animation-delay:-7s]" />
        <div className="mx-auto max-w-5xl px-5 pt-10 pb-12 text-center sm:px-8 sm:pt-16 lg:pt-20 lg:pb-16">
          <h1 className="hero-up [--d:0ms] font-display text-[clamp(1.85rem,5vw,3.4rem)] leading-[1.15] font-semibold">
            Order food and groceries from shops near you
          </h1>
          <p className="hero-up [--d:90ms] mx-auto mt-4 max-w-2xl text-base text-white/90 sm:mt-5 sm:text-lg">
            Order from the kitchens and kiranas on your street and pay what you would pay at their counter.
          </p>

          <form
            action="/search"
            role="search"
            className="hero-up [--d:180ms] mx-auto mt-8 flex max-w-3xl flex-col gap-3 text-left text-ink-900 transition-shadow sm:mt-9 sm:h-16 sm:flex-row sm:gap-0 sm:overflow-hidden sm:rounded-full sm:bg-white sm:shadow-xl sm:focus-within:shadow-[0_0_0_4px_rgb(255_255_255/0.35),0_20px_40px_rgb(0_0_0/0.18)]"
          >
            <Link
              href="/location"
              className="flex h-12 w-fit max-w-full items-center gap-2 self-center rounded-full bg-white px-4 shadow-md transition-colors hover:bg-ink-50 sm:h-auto sm:w-60 sm:max-w-none sm:self-auto sm:rounded-none sm:border-r sm:border-ink-100 sm:pr-5 sm:pl-6 sm:shadow-none"
            >
              <PinIcon className="size-5 shrink-0 text-brand-500" />
              <span className="truncate text-sm font-medium">Choose your location</span>
            </Link>
            <div className="flex h-14 min-w-0 items-center gap-2 rounded-full sm:flex-1 bg-white py-1.5 pr-1.5 pl-5 shadow-xl sm:h-auto sm:gap-3 sm:rounded-none sm:py-2 sm:pr-2 sm:pl-5 sm:shadow-none">
              <label className="flex h-full min-w-0 flex-1 items-center gap-3">
                <SearchIcon className="size-5 shrink-0 text-ink-500" />
                <span className="sr-only">Search</span>
                <input
                  name="q"
                  type="search"
                  placeholder="Search dishes &amp; items"
                  className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink-500"
                />
              </label>
              <button
                type="submit"
                className="h-full shrink-0 rounded-full bg-ink-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-ink-800 sm:px-8 sm:text-base"
              >
                Search
              </button>
            </div>
          </form>

          <p className="hero-up [--d:260ms] mt-5 flex flex-wrap justify-center gap-x-3 gap-y-1 text-sm text-white/85">
            <span>Popular:</span>
            {POPULAR.map((word) => (
              <Link
                key={word}
                href={'/search?q=' + encodeURIComponent(word)}
                className="font-semibold text-white underline-offset-4 hover:underline"
              >
                {word}
              </Link>
            ))}
          </p>

          <ul className="mt-9 grid grid-cols-2 gap-3 text-left lg:grid-cols-4">
            {PROMISES.map(({ icon: Icon, title, body, tone }, i) => (
              <li
                key={title}
                style={{ '--d': `${340 + i * 80}ms` } as React.CSSProperties}
                className="hero-up group flex flex-col items-start gap-2.5 rounded-xl bg-white p-3.5 text-ink-900 shadow-[0_8px_24px_rgb(120_30_0/0.18)] transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[0_14px_32px_rgb(120_30_0/0.26)] sm:flex-row sm:items-center sm:gap-3.5 sm:p-4">
                <span className={'grid size-10 shrink-0 place-items-center rounded-xl text-white transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 sm:size-11 ' + tone}>
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-[0.95rem] leading-snug font-semibold sm:text-base">{title}</span>
                  <span className="mt-0.5 block text-[0.8rem] leading-snug text-ink-600 sm:text-sm">{body}</span>
                </span>
              </li>
            ))}
          </ul>

          <GetApp tone="onPhoto" className="hero-up [--d:700ms] mt-10 justify-center" />
          <p className="hero-up [--d:780ms] mt-6 text-sm text-white/85">
            Own a shop or kitchen?{' '}
            <Link href="/business/apply" className="font-semibold text-white underline underline-offset-4">
              List it on Localty
            </Link>
          </p>
        </div>
      </section>

      {/* ---------- popular rows ---------- */}
      <section className="mx-auto max-w-7xl space-y-10 px-5 pt-12 sm:px-8 lg:px-10">
        <PhotoRow title="Popular dishes" href="/browse" items={DISHES} />
        <PhotoRow title="Daily essentials" href="/browse?mode=items" items={ESSENTIALS} />
      </section>
    </>
  );
}

function PhotoRow({ title, href, items }: { title: string; href: string; items: Array<{ name: string; photo: string }> }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-2xl font-semibold">{title}</h2>
        <Link href={href} className="text-sm font-semibold text-brand-600 hover:underline">
          See all
        </Link>
      </div>
      <ul className="no-scrollbar -mx-5 mt-4 flex gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0 lg:grid-cols-8">
        {items.map((item) => (
          <li key={item.name} className="shrink-0">
            <Link href={href} className="group flex w-24 flex-col items-center gap-2 sm:w-auto">
              <span className="relative size-24 overflow-hidden rounded-full bg-[var(--tile)] ring-1 ring-[var(--line)] transition-shadow group-hover:shadow-lg sm:size-28">
                <Image
                  src={item.photo}
                  alt=""
                  fill
                  sizes="112px"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </span>
              <span className="text-sm font-medium">{item.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
