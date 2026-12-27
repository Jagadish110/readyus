import Image from 'next/image';
import Link from 'next/link';
import { AndroidIcon, APK_URL } from '@/components/home/get-app';
import { ChevronIcon, PinIcon, SearchIcon } from '@/components/shell/icons';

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

// What Localty solves, printed as lines on a bill: each promise with the number that proves it.
const BILL = [
  { promise: 'Counter prices', proof: '₹180' },
  { promise: 'No platform fee', proof: '₹0' },
  { promise: 'Zero commission', proof: '₹0' },
  { promise: 'Shops near you', proof: '1.2 km' }
];

export function Hero() {
  return (
    <>
      {/*
        One screen that holds everything: search, headline, the two ways in, then the app with a printed bill that
        proves the four promises. A small sign hangs from the top edge for shop owners. The grid areas do the
        reordering between phones and desktop, so there is one copy of each block.
      */}
      <section className="lg:px-4 lg:pt-4">
        <div className="relative overflow-hidden rounded-b-[28px] bg-brand-500 text-white lg:rounded-t-[36px] lg:rounded-b-[50%_56px]">
          <div className="relative mx-auto grid max-w-2xl grid-cols-1 px-4 pt-2 pb-5 [--phone:8.25rem] [grid-template-areas:'search'_'text'_'scene'] sm:px-6 sm:pt-18 sm:pb-9 sm:[--phone:13rem] lg:max-w-7xl lg:grid-cols-[minmax(0,1fr)_auto] lg:grid-rows-[1fr_auto_auto_1fr] lg:gap-x-6 lg:px-10 lg:pt-8 lg:pb-9 lg:[--phone:calc(clamp(34rem,100svh-11rem,46rem)/2.21)] lg:[grid-template-areas:'._scene'_'text_scene'_'search_scene'_'._scene'] xl:gap-x-16">
            <ShopSign />

            <div className="self-center [grid-area:text]">
              <h1 className="hero-up [--d:0ms] text-balance font-display text-[clamp(1.4rem,7vw,1.8rem)] leading-[1.12] font-semibold tracking-[-0.02em] sm:text-[2.5rem] lg:max-w-[14ch] lg:text-[clamp(2.7rem,3.8vw,3.6rem)] lg:leading-[1.08]">
                Order food and groceries from shops near you
              </h1>
              <p className="hero-up [--d:90ms] mt-2 max-w-lg text-[0.85rem] leading-snug text-white sm:mt-3 sm:text-lg lg:mt-3.5">
                <span className="sm:hidden">Pay the same price as at the shop counter.</span>
                <span className="hidden sm:inline">
                  Order from the kitchens and kiranas on your street and pay what you would pay at their counter.
                </span>
              </p>
              <div className="hero-up [--d:160ms] mt-3.5 grid grid-cols-2 gap-2 sm:mt-5 sm:flex sm:flex-wrap sm:gap-3">
                <Link
                  href="/browse"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-2 text-sm whitespace-nowrap font-semibold text-ink-900 transition-colors hover:bg-ink-50 active:scale-[0.98] sm:h-12 sm:px-6 sm:text-base lg:order-last"
                >
                  Continue on web <span aria-hidden>→</span>
                </Link>
                <a
                  href={APK_URL}
                  download="localty.apk"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-ink-900 px-3 text-sm font-semibold text-white transition-colors hover:bg-ink-800 active:scale-[0.98] sm:h-12 sm:px-6 sm:text-base"
                >
                  <AndroidIcon className="size-5 text-[#3DDC84]" /> Download app
                </a>
              </div>
            </div>

            <HeroSearch className="hero-up [--d:220ms] mb-4 [grid-area:search] sm:mb-7 lg:mt-7 lg:mb-0" />

            <div className="mt-5 flex items-center justify-center [grid-area:scene] sm:mt-8 lg:mt-0">
              <Bill />
              <div className="hero-up shrink-0 [--d:240ms]">
                <PhoneMockup />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pt-7 lg:pt-10">
        <div className="flex flex-wrap items-center justify-center gap-1.5 text-sm sm:gap-2">
          <span className="w-full text-center text-[var(--text-muted)] sm:mr-1 sm:w-auto">Popular searches</span>
          {POPULAR.map((word) => (
            <Link
              key={word}
              href={'/search?q=' + encodeURIComponent(word)}
              className="inline-flex h-11 items-center rounded-full bg-[var(--surface)] px-2.5 font-semibold ring-1 ring-[var(--line)] hover:ring-brand-500 sm:px-4"
            >
              {word}
            </Link>
          ))}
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

/** A till receipt for one dish. It prints itself on load, then the stamp lands. */
function Bill() {
  return (
    <div className="relative z-10 -mr-5 min-w-0 flex-1 -rotate-3 drop-shadow-[0_14px_22px_rgb(90_24_0/0.35)] sm:-mr-8 sm:max-w-76 lg:w-52 lg:flex-none xl:w-76">
      <div className="bill-paper bg-[#fffdf6] px-4 pt-4 pb-6 font-mono text-ink-900 sm:px-6 sm:pt-6 sm:pb-8 lg:px-4 xl:px-6">
        <p className="flex items-baseline justify-between gap-2 border-b-2 border-dashed border-ink-900/25 pb-2.5 text-xs sm:text-sm lg:text-xs xl:text-sm">
          <span className="font-bold">Localty bill</span>
          <span>1 biryani</span>
        </p>
        <dl className="py-1.5 sm:py-2.5">
          {BILL.map(({ promise, proof }) => (
            <div key={promise} className="flex items-baseline justify-between gap-2 py-1.5">
              <dt className="text-[0.85rem] font-bold tracking-tight whitespace-nowrap sm:text-base lg:text-xs xl:text-base">{promise}</dt>
              <dd className="text-lg leading-none font-bold whitespace-nowrap text-brand-600 sm:text-2xl lg:text-lg xl:text-2xl">{proof}</dd>
            </div>
          ))}
        </dl>
        <div className="flex items-center justify-between gap-3 border-t-2 border-dashed border-ink-900/25 pt-2.5">
          <p className="font-sans text-xs leading-snug text-ink-600">Sample bill. Shops may charge for delivery.</p>
          <p className="bill-stamp shrink-0 -rotate-8 rounded-md border-2 border-emerald-700 px-1.5 py-1 text-center text-xs leading-tight font-bold text-emerald-700 uppercase">
            No
            <br />
            mark-up
          </p>
        </div>
      </div>
    </div>
  );
}

/** A shop-door sign on two strings, hung from the top edge of the hero: a hint for owners, not a section. */
function ShopSign() {
  return (
    <Link
      href="/business/apply"
      className="hero-sign group absolute top-0 right-4 z-20 text-white sm:right-6 lg:right-[calc(var(--phone)+4.5rem)] xl:right-[calc(var(--phone)+6rem)]"
    >
      <span className="sign-swing block">
        <span aria-hidden className="mx-auto flex h-2 w-3/5 justify-between sm:h-4 lg:h-9">
          <span className="w-0.5 bg-ink-900" />
          <span className="w-0.5 bg-ink-900" />
        </span>
        <span className="flex items-center gap-2 rounded-lg bg-ink-900 px-2.5 py-1 text-xs leading-tight font-semibold shadow-[0_8px_16px_rgb(90_24_0/0.3)] transition-colors duration-300 group-hover:bg-white group-hover:text-ink-900 sm:py-1.5 lg:px-4 lg:py-2.5 lg:text-sm">
          <span>
            Own a shop
            <br />
            or kitchen?
          </span>
          <span aria-hidden className="text-base text-brand-300 transition duration-300 group-hover:translate-x-1 group-hover:text-brand-600">
            →
          </span>
          <span className="sr-only">List it on Localty</span>
        </span>
      </span>
    </Link>
  );
}

/** Location and search: a line of text over a white search box on phones, one white bar from tablet size up. */
function HeroSearch({ className }: { className: string }) {
  return (
    <form
      action="/search"
      role="search"
      className={
        'search-hover text-ink-900 transition-[translate,box-shadow] duration-300 sm:hover:-translate-y-1 sm:hover:shadow-[0_18px_36px_rgb(110_30_0/0.38)] sm:hover:ring-4 sm:hover:ring-white/40 sm:flex sm:h-14 sm:overflow-hidden sm:rounded-full sm:bg-white sm:shadow-[0_10px_28px_rgb(110_30_0/0.2)] sm:focus-within:ring-4 sm:focus-within:ring-white/40 ' +
        className
      }
    >
      <Link
        href="/location"
        className="flex h-11 w-fit items-center gap-1.5 text-white transition-colors sm:h-auto sm:shrink-0 sm:gap-2 sm:border-r sm:border-ink-100 sm:pr-4 sm:pl-5 sm:text-ink-900 sm:hover:bg-ink-50"
      >
        <PinIcon className="size-5 shrink-0 sm:text-brand-500" />
        <span className="text-[0.95rem] font-semibold sm:text-sm sm:font-medium">
          <span className="lg:max-xl:sr-only">Choose </span>
          <span className="lg:max-xl:capitalize">location</span>
        </span>
        <ChevronIcon className="size-4 shrink-0 sm:hidden" />
      </Link>
      <div className="flex h-13 min-w-0 items-center gap-2 rounded-full bg-white p-1 pl-4 shadow-[0_8px_22px_rgb(110_30_0/0.2)] focus-within:ring-4 focus-within:ring-white/40 sm:h-auto sm:flex-1 sm:p-1.5 sm:pl-4 sm:shadow-none sm:focus-within:ring-0">
        <label className="flex h-full min-w-0 flex-1 items-center gap-2.5">
          <SearchIcon className="search-icon size-5 shrink-0 text-ink-500 lg:max-xl:hidden" />
          <span className="sr-only">Search dishes and items</span>
          <input
            name="q"
            type="search"
            enterKeyHint="search"
            placeholder="Search dishes &amp; items"
            className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink-500"
          />
        </label>
        <button type="submit" className="h-full shrink-0 rounded-full bg-ink-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-ink-800 sm:px-6">
          Search
        </button>
      </div>
    </form>
  );
}

/**
 * The Android app's home screen in a phone frame, always whole. On desktop it is as tall as the first screen allows.
 * Everything inside is sized from the phone's width (cqw), so it scales as one picture.
 */
function PhoneMockup() {
  return (
    <div className="w-[var(--phone)]">
      <div className="@container">
        <div className="rounded-[14cqw] bg-ink-900 p-[3.2cqw] shadow-[0_18px_40px_rgb(110_30_0/0.35)]">
          <div className="overflow-hidden rounded-[11cqw] bg-[#fffdf9]">
            <div aria-hidden className="relative flex h-[12cqw] items-center justify-between px-[8cqw] text-[4cqw] font-semibold text-ink-900">
              <span>9:41</span>
              <span className="absolute top-[3cqw] left-1/2 h-[6.4cqw] w-[26cqw] -translate-x-1/2 rounded-full bg-ink-900" />
              <span className="h-[3.4cqw] w-[6.6cqw] rounded-[1cqw] border border-ink-900 p-px">
                <span className="block h-full w-3/4 rounded-[0.4cqw] bg-ink-900" />
              </span>
            </div>
            <Image
              src="/app-screen.webp"
              alt="The Localty app: search, dish categories, restaurants and the Home, Cart, Orders and Profile tabs"
              width={720}
              height={1549}
              preload
              sizes="340px"
              className="h-auto w-full"
            />
          </div>
        </div>
      </div>
    </div>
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
