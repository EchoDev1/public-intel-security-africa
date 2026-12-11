'use client';

import React, { useState, useEffect } from 'react';
import { Mail, ShieldCheck, CheckCircle2, Send, Lock } from 'lucide-react';

export default function NewsletterSection() {
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState({
    headline: 'Essential Strategic Intelligence, Delivered Before the Markets Open',
    subtitle: 'Join over 42,000 defense policymakers, intelligence officers, maritime operators, diplomats, and corporate risk leaders receiving our daily curated security assessments across Africa.',
    ctaText: 'Subscribe to Wire'
  });

  useEffect(() => {
    let active = true;
    const fetchSettings = async () => {
      try {
        const res = await fetch('/api/newsletter');
        const data = await res.json();
        if (active && data?.success && data?.settings) {
          setSettings(prev => ({
            ...prev,
            ...data.settings
          }));
        }
      } catch (_) {}
    };

    fetchSettings();
    const handleUpdate = (e) => {
      if (e?.detail) {
        setSettings(prev => ({ ...prev, ...e.detail }));
      } else {
        fetchSettings();
      }
    };
    window.addEventListener('pisa_newsletter_settings_updated', handleUpdate);
    return () => {
      active = false;
      window.removeEventListener('pisa_newsletter_settings_updated', handleUpdate);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.error) {
        setErrorMsg(data?.error || 'Unable to subscribe right now. Please check your email and try again.');
        return;
      }
      setIsSubscribed(true);
    } catch (err) {
      console.warn('Newsletter submission error:', err);
      setErrorMsg('Network error. Please try again when connected.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-12 sm:py-16 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-5xl mx-auto px-4">
        <div className="relative rounded-3xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 p-6 sm:p-8 md:p-12 shadow-lg overflow-hidden transition-colors">
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center gap-2">
                <span className="p-1 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-400">
                  <Mail className="w-4 h-4" />
                </span>
                <span className="text-xs font-black uppercase tracking-widest text-amber-800 dark:text-amber-400">
                  The 0600 Hours Continental Intel Briefing
                </span>
              </div>

              <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white font-serif leading-tight">
                {settings.headline}
              </h2>

              <p className="text-xs md:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {settings.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400 pt-1 font-medium">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>No commercial ads or spam</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>One-click unencrypted opt-out</span>
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              {isSubscribed ? (
                <div className="p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h4 className="text-base font-bold text-emerald-900 dark:text-emerald-200">
                    Briefing Subscription Active
                  </h4>
                  <p className="text-xs text-emerald-700 dark:text-emerald-300">
                    Your first classified intelligence roundup will dispatch at 06:00 UTC tomorrow morning.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div>
                    <input
                      type="email"
                      required
                      placeholder="Enter official or encrypted email..."
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-600 transition-colors shadow-inner"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-all hover:scale-102"
                  >
                    <Send className="w-4 h-4" />
                    <span>{loading ? 'Registering Dispatch...' : (settings.ctaText || 'Subscribe to Strategic Briefing')}</span>
                  </button>
                  {errorMsg && (
                    <p role="alert" className="text-xs text-red-600 dark:text-red-400 text-center font-medium">
                      {errorMsg}
                    </p>
                  )}
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 text-center">
                    Protected by Plugins Media zero-compromise confidentiality protocols.
                  </p>
                </form>
              )}
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
