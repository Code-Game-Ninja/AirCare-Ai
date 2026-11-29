import type { Metadata } from 'next';
import './globals.css';
import { AirCareProvider } from '@/components/layout/AirCareProvider';
import { SiteEntranceIntro } from '@/components/ui/SiteEntranceIntro';

export const metadata: Metadata = {
  title: 'AirCare AI — Breathe Better. Live Smarter.',
  description:
    'GenAI-powered air quality, winter smog, and sustainable lifestyle assistant with automatic API orchestration, Indian CPCB National AQI analytics, indoor air protection, and environmental impact tracking.',
  openGraph: {
    title: 'AirCare AI — Breathe Better. Live Smarter.',
    description:
      'GenAI-powered air quality, winter smog, and sustainable lifestyle assistant with automatic API orchestration, Indian CPCB National AQI analytics, indoor air protection, and environmental impact tracking.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AirCare AI — Breathe Better. Live Smarter.',
    description:
      'GenAI-powered air quality, winter smog, and sustainable lifestyle assistant with automatic API orchestration, Indian CPCB National AQI analytics, indoor air protection, and environmental impact tracking.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#F3F5F7] text-slate-900 antialiased selection:bg-slate-900 selection:text-white"
        style={{ fontFamily: 'var(--font-sans), sans-serif' }}
      >
        <AirCareProvider>
          <SiteEntranceIntro />
          {children}
        </AirCareProvider>
      </body>
    </html>
  );
}
