import { SITE_CONFIG } from '@/lib/config/site';

/**
 * Web App Manifest for Public Intel Security Africa PWA.
 * Served automatically by Next.js App Router at /manifest.webmanifest.
 */
export default function manifest() {
  return {
    name: SITE_CONFIG.name,
    short_name: SITE_CONFIG.shortName,
    description: SITE_CONFIG.description,
    start_url: '/?source=pwa',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#ffffff',
    theme_color: '#0f172a',
    categories: ['news', 'politics', 'security'],
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/icon-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Continental Threat Matrix',
        short_name: 'Threat Matrix',
        description: 'Live regional security threat levels across Africa',
        url: '/threat-matrix',
        icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Public Intel Radio (24/7)',
        short_name: 'Live Radio',
        description: 'Listen to 24/7 continental security intelligence broadcasts',
        url: '/radio',
        icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Special Intelligence Reports',
        short_name: 'Special Reports',
        description: 'Deep-dive dossiers and strategic briefings',
        url: '/special-reports',
        icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Eyewitness Wire',
        short_name: 'Eyewitness',
        description: 'Submit or review verified field intelligence dispatches',
        url: '/eyewitness-reports',
        icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' }],
      },
    ],
  };
}
