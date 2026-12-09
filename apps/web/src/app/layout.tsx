import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { LocaleProvider } from '@/providers/LocaleProvider';
import { AuthProvider } from '@/providers/AuthProvider';
import { CoupleDataProvider } from '@/providers/CoupleDataProvider';
import { MemoriesProvider } from '@/providers/MemoriesProvider';
import { MapProvider } from '@/providers/MapProvider';
import { NotificationsProvider } from '@/providers/NotificationsProvider';
import { RitualsProvider } from '@/providers/RitualsProvider';
import { Phase09Provider } from '@/providers/Phase09Provider';
import { Phase10Provider } from '@/providers/Phase10Provider';
import { OurhomeProvider } from '@/providers/OurhomeProvider';
import { AppShell } from '@/components/layout/AppShell';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
  display: 'optional',
});

export const metadata: Metadata = {
  title: 'bnus. — Just us, always.',
  description: 'Private couple space for sharing moments, milestones, and voluntary location.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'bnus.',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F5F7FC' },
    { media: '(prefers-color-scheme: dark)', color: '#061526' },
  ],
};

const noFoucScript = `
(function(){
  try {
    var t = localStorage.getItem('bnus-theme');
    if (t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
    }
    var l = localStorage.getItem('bnus-locale');
    if (l === 'en' || l === 'vi') document.documentElement.lang = l;
    if (localStorage.getItem('bnus-live-auth-cache-v1')) {
      document.documentElement.setAttribute('data-has-session', '1');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" data-theme="light" className={plusJakarta.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: noFoucScript }} />
      </head>
      <body className="antialiased">
        <ThemeProvider>
          <LocaleProvider>
            <AuthProvider>
              <CoupleDataProvider>
                <MemoriesProvider>
                  <MapProvider>
                    <RitualsProvider>
                      <Phase09Provider>
                        <Phase10Provider>
                          <OurhomeProvider>
                            <NotificationsProvider>
                              <AppShell>{children}</AppShell>
                            </NotificationsProvider>
                          </OurhomeProvider>
                        </Phase10Provider>
                      </Phase09Provider>
                    </RitualsProvider>
                  </MapProvider>
                </MemoriesProvider>
              </CoupleDataProvider>
            </AuthProvider>
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
