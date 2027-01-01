import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'Vayu — Your Air Quality Guardian',
  description:
    'Live air quality data for any city on Earth. Personalized health plans, alerts, and AI-powered insights for your family.',
  keywords: ['air quality', 'AQI', 'PM2.5', 'health', 'family', 'alerts'],
  openGraph: {
    title: 'Vayu — Your Air Quality Guardian',
    description: 'Live air quality for any city. Personalized health plans and AI insights for your family.',
    type: 'website',
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#0ea5e9" />
        <link rel="icon" href="/icons/icon-192.png" />
        <link rel="apple-touch-icon" href="/icons/icon-192.png" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('vayu-theme')==='dark'||(!localStorage.getItem('vayu-theme')&&matchMedia('(prefers-color-scheme:dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen bg-slate-50 antialiased dark:bg-slate-900">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
