import './globals.css';
import { ThemeProvider } from '@/context/ThemeContext';
import { RadioProvider } from '@/context/RadioContext';
import { AuthProvider } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import BreakingTicker from '@/components/BreakingTicker';
import RadioPlayerBar from '@/components/RadioPlayerBar';
import Footer from '@/components/Footer';
import JsonLd from '@/components/seo/JsonLd';
import PwaManager from '@/components/PwaManager';
import { SITE_CONFIG } from '@/lib/config/site';

const baseUrl = new URL(SITE_CONFIG.url);

export const metadata = {
  metadataBase: baseUrl,
  title: {
    default: `${SITE_CONFIG.name} | Multi-Platform Security Intelligence Media`,
    template: `%s | ${SITE_CONFIG.name}`,
  },
  description: SITE_CONFIG.description,
  keywords: SITE_CONFIG.defaultKeywords,
  authors: [{ name: 'Public Intel Security Africa Editorial Board', url: SITE_CONFIG.url }],
  creator: 'Plugins Media Limited',
  publisher: SITE_CONFIG.publisher.name,
  applicationName: SITE_CONFIG.name,
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: './',
  },
  icons: {
    icon: [
      { url: '/images/logo/favicon-symbol.png', sizes: '64x64', type: 'image/png' },
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: SITE_CONFIG.shortName,
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_CONFIG.url,
    siteName: SITE_CONFIG.name,
    title: `${SITE_CONFIG.name} | Multi-Platform Security Intelligence Media`,
    description: SITE_CONFIG.description,
    images: [
      {
        url: '/images/logo/logo-dark.png',
        width: 1200,
        height: 630,
        alt: `${SITE_CONFIG.name} - Official Intelligence Banner`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_CONFIG.name,
    description: SITE_CONFIG.description,
    site: SITE_CONFIG.socials.twitterHandle,
    creator: SITE_CONFIG.socials.twitterHandle,
    images: ['/images/logo/logo-dark.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || '',
    bing: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION || '',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0f172a',
};

const globalSchema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': ['NewsMediaOrganization', 'Organization'],
      '@id': `${SITE_CONFIG.url}/#organization`,
      name: SITE_CONFIG.name,
      legalName: SITE_CONFIG.publisher.legalName,
      url: SITE_CONFIG.url,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_CONFIG.url}/images/logo/logo-dark.png`,
        width: 600,
        height: 120,
      },
      sameAs: [
        SITE_CONFIG.socials.twitter,
        SITE_CONFIG.socials.linkedin,
        SITE_CONFIG.socials.youtube,
        SITE_CONFIG.socials.facebook,
      ],
      publishingPrinciples: `${SITE_CONFIG.url}/about`,
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'editorial desk',
        url: `${SITE_CONFIG.url}/contacts`,
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_CONFIG.url}/#website`,
      url: SITE_CONFIG.url,
      name: SITE_CONFIG.name,
      publisher: {
        '@id': `${SITE_CONFIG.url}/#organization`,
      },
      potentialAction: {
        '@type': 'SearchAction',
        target: `${SITE_CONFIG.url}/coverage?search={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preload" as="image" href="/images/logo/logo-light.png" />
        <link rel="preload" as="image" href="/images/logo/logo-dark.png" />
        <script
          id="theme-init"
          dangerouslySetInnerHTML={{
            __html: `
              try {
                localStorage.removeItem('pi-theme');
                document.documentElement.classList.remove('dark');
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans antialiased selection:bg-amber-500 selection:text-white transition-colors duration-200">
        <JsonLd data={globalSchema} />
        <ThemeProvider>
          <RadioProvider>
            <AuthProvider>
              <BreakingTicker />
              <Navbar />
              <main className="flex-1 w-full bg-white dark:bg-slate-950">
                {children}
              </main>
              <Footer />
              <RadioPlayerBar />
              <PwaManager />
            </AuthProvider>
          </RadioProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
