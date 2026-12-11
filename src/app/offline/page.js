'use client';

import React from 'react';
import Link from 'next/link';
import { WifiOff, RefreshCw, Home, Shield, Radio } from 'lucide-react';

export default function OfflinePage() {
  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-16 bg-white dark:bg-slate-950 transition-colors">
      <div className="max-w-xl w-full p-8 sm:p-12 rounded-3xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl text-center space-y-6">
        <div className="w-20 h-20 mx-auto rounded-3xl bg-amber-100 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-800 flex items-center justify-center text-amber-700 dark:text-amber-400 shadow-sm">
          <WifiOff className="w-10 h-10" />
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-200 dark:bg-slate-800 text-[11px] font-mono uppercase tracking-widest text-slate-700 dark:text-slate-300 font-bold">
          <Shield className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          <span>OFFLINE MODE // CONTINENTAL WIRE STANDBY</span>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-black font-serif text-slate-900 dark:text-white">
            Connection Interrupted
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-md mx-auto">
            You are currently offline. Previously visited intelligence dispatches remain accessible, and live feeds will resume automatically once your connection returns.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs uppercase tracking-wider shadow-md transition-all flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry Connection</span>
          </button>

          <Link
            href="/"
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-slate-900 dark:bg-black hover:bg-slate-800 text-white font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-xs"
          >
            <Home className="w-4 h-4 text-amber-400" />
            <span>Home Wire</span>
          </Link>

          <Link
            href="/radio"
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2"
          >
            <Radio className="w-4 h-4 text-amber-700 dark:text-amber-400" />
            <span>Live Radio</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
