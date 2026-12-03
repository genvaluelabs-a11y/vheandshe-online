import type { Metadata, Viewport } from 'next';
import '@fontsource/bodoni-moda/latin-400.css';
import '@fontsource/bodoni-moda/latin-500.css';
import '@fontsource/bodoni-moda/latin-400-italic.css';
import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/latin-500.css';
import '@fontsource/manrope/latin-600.css';
import '@fontsource/manrope/latin-700.css';
import './globals.css';
import { BagProvider } from '@/components/BagProvider';
import { AuthProvider } from '@/lib/auth/AuthProvider';
import { AccountProvider } from '@/lib/account';
import { CatalogProvider } from '@/lib/catalog';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BagDrawer from '@/components/BagDrawer';
import ScrollFx from '@/components/ScrollFx';
import StyleMe from '@/components/StyleMe';
import { site } from '@/data/site';

export const metadata: Metadata = {
  title: { default: `${site.name} | Dress boutique in Shawnee, KS`, template: `%s | ${site.name}` },
  description: 'Dresses for every after. Shop midis, maxis and evening gowns online, then try them on at our boutique at 6435 Quivira Rd, Shawnee, Kansas.',
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#ffffff' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://images.unsplash.com" />
      </head>
      <body>
        <AuthProvider>
        <AccountProvider>
        <CatalogProvider>
        <BagProvider>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-white focus:p-3">Skip to content</a>
          <Header />
          <main id="main">{children}</main>
          <Footer />
          <BagDrawer />
          <StyleMe />
          <ScrollFx />
        </BagProvider>
        </CatalogProvider>
        </AccountProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
