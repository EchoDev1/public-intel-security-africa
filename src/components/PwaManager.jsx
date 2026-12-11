'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Download, RefreshCw, WifiOff, X, Share } from 'lucide-react';

const DISMISS_KEY = 'pisa_pwa_install_dismissed_v1';

const subscribeOnline = (callback) => {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
};

const getOnlineSnapshot = () => navigator.onLine;
const getOnlineServerSnapshot = () => true;

export default function PwaManager() {
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    getOnlineServerSnapshot
  );

  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [waitingWorker, setWaitingWorker] = useState(null);

  useEffect(() => {
    // Register Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .then((registration) => {
          if (registration.waiting) {
            setWaitingWorker(registration.waiting);
          }
          registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing;
            if (!newWorker) return;
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                setWaitingWorker(newWorker);
              }
            });
          });
        })
        .catch(() => {});
    }

    // Check if install prompt was dismissed or already running standalone
    const rafId = requestAnimationFrame(() => {
      try {
        const isStandalone =
          window.matchMedia('(display-mode: standalone)').matches ||
          window.navigator.standalone === true;
        if (isStandalone) {
          setDismissed(true);
          return;
        }
        const wasDismissed = localStorage.getItem(DISMISS_KEY) === '1';
        setDismissed(wasDismissed);

        const isIOS =
          /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
        if (isIOS && !wasDismissed) {
          setShowIosGuide(true);
        }
      } catch (_) {}
    });

    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      try {
        if (localStorage.getItem(DISMISS_KEY) !== '1') {
          setDismissed(false);
        }
      } catch (_) {
        setDismissed(false);
      }
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setShowIosGuide(false);
      setDismissed(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        setDeferredPrompt(null);
        setDismissed(true);
      }
    } catch (_) {}
  };

  const handleDismiss = () => {
    setDismissed(true);
    setShowIosGuide(false);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch (_) {}
  };

  const handleUpdateReload = () => {
    if (waitingWorker) {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    }
    window.location.reload();
  };

  return (
    <>
      {!isOnline && (
        <div
          role="status"
          className="fixed top-0 inset-x-0 z-50 bg-amber-700 text-white text-xs font-semibold px-4 py-2 flex items-center justify-center gap-2 shadow-md"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>You are offline. Showing cached dispatches where available.</span>
        </div>
      )}

      {waitingWorker && (
        <div className="fixed bottom-20 right-4 z-50 max-w-sm rounded-2xl bg-slate-900 text-white border border-slate-700 p-4 shadow-2xl flex items-center gap-3">
          <RefreshCw className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="text-xs flex-1">
            <div className="font-bold">Update Available</div>
            <div className="text-slate-300 text-[11px]">Reload for the latest intelligence wire build.</div>
          </div>
          <button
            type="button"
            onClick={handleUpdateReload}
            className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shrink-0"
          >
            Reload
          </button>
        </div>
      )}

      {!dismissed && (deferredPrompt || showIosGuide) && (
        <div className="fixed bottom-20 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm z-40 rounded-2xl bg-slate-900 text-white border border-slate-700 p-4 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Install Public Intel App
              </div>
              {deferredPrompt ? (
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Add Public Intel Security Africa to your home screen for instant launch and offline reading.
                </p>
              ) : (
                <p className="text-[11px] text-slate-300 leading-relaxed flex items-center gap-1 flex-wrap">
                  Tap <Share className="w-3 h-3 inline text-amber-400" /> Share and choose{' '}
                  <span className="font-semibold text-white">&ldquo;Add to Home Screen&rdquo;</span>.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss install prompt"
              className="text-slate-400 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {deferredPrompt && (
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={handleDismiss}
                className="px-3 py-1.5 rounded-lg text-xs text-slate-300 hover:text-white"
              >
                Not now
              </button>
              <button
                type="button"
                onClick={handleInstallClick}
                className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Install App</span>
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
