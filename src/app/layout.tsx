import type { Metadata, Viewport } from 'next';
import { Inter, Poppins } from 'next/font/google';
import './globals.css';

// Classic food-delivery type: Poppins for headings, Inter for everything you read.
const poppins = Poppins({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-poppins', display: 'swap' });
const inter = Inter({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-inter', display: 'swap' });

export const metadata: Metadata = {
  title: {
    default: 'Localty — Shop in Your Radius',
    template: '%s · Localty'
  },
  description:
    'Food, groceries and everyday essentials from approved sellers near you. Localty only shows what can actually reach your door.',
  applicationName: 'Localty',
  appleWebApp: { capable: true, title: 'Localty', statusBarStyle: 'default' }
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ff4d1c' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0807' }
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${poppins.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        {/* Marks the document as scripted and applies the stored theme, both
            before paint: no flash, and scroll reveals stay off without JS. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var d=document.documentElement;d.classList.add('js');try{var t=localStorage.getItem('readyus-theme')||'system';if(t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches)){d.dataset.theme='dark'}}catch(e){}})()`
          }}
        />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
