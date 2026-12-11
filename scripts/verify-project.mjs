import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = process.cwd();

const requiredFiles = [
  'src/app/manifest.js',
  'src/app/offline/page.js',
  'src/components/PwaManager.jsx',
  'public/sw.js',
  'public/icons/icon-192x192.png',
  'public/icons/icon-512x512.png',
  'public/icons/icon-maskable-192x192.png',
  'public/icons/icon-maskable-512x512.png',
  'public/icons/apple-touch-icon.png',
];

for (const rel of requiredFiles) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) {
    console.error(`Missing required PWA/project file: ${rel}`);
    process.exit(1);
  }
}

const swContent = fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8');
for (const eventName of ["'install'", "'activate'", "'fetch'", "'push'", "'notificationclick'"]) {
  if (!swContent.includes(eventName)) {
    console.error(`Service worker missing ${eventName} listener.`);
    process.exit(1);
  }
}

console.log('✓ PWA files and service worker verified.');
console.log('Running ESLint (--max-warnings=0)...');
execSync('npx eslint --max-warnings=0', { stdio: 'inherit' });

console.log('Running Next.js production build...');
execSync('npx next build', { stdio: 'inherit' });

console.log('✓ Full project verification passed with 0 errors and 0 warnings.');
