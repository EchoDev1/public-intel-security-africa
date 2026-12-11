'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Shield, 
  Radio, 
  Tv, 
  Lock, 
  Globe, 
  MapPin, 
  ArrowUpRight,
  Headphones,
  Calendar,
  Sparkles,
  Award
} from 'lucide-react';
import Logo from './Logo';
import SocialIcon from './SocialIcon';
import { INITIAL_SOCIAL_LINKS } from '@/lib/data/socials';

const DEFAULT_FOOTER_SETTINGS = {
  aboutText: 'Public Intel Security Africa is a leading multi-platform security media production of Plugins Media Limited, dedicated to reshaping public discourse on security through informed journalism, expert analysis, strategic dialogue, and solution-driven events.',
  headOffice: 'Plot 428 Constitution Ave, Central Business District, Abuja / Lagos, Nigeria',
  nairobiOffice: 'Riverside Square, Nairobi, Kenya',
  copyright: 'Public Intel Security Africa. A Multi-Platform Media Production of Plugins Media Limited. All rights reserved.',
  hotlineEmail: 'Info@publicintelsecurity.africa',
  hotlinePhone: 'Signal / PGP: 09090001515'
};

export default function Footer() {
  const [footerSettings, setFooterSettings] = useState(DEFAULT_FOOTER_SETTINGS);
  const [bureauContacts, setBureauContacts] = useState([]);
  const [socialLinks, setSocialLinks] = useState(INITIAL_SOCIAL_LINKS);

  useEffect(() => {
    let active = true;
    const fetchFooterData = async () => {
      try {
        const [platformRes, partnerRes] = await Promise.all([
          fetch('/api/platform-config').catch(() => null),
          fetch('/api/partnerships').catch(() => null)
        ]);

        if (active && platformRes && platformRes.ok) {
          const pData = await platformRes.json();
          if (active && pData?.success) {
            if (pData.footerSettings) setFooterSettings(prev => ({ ...prev, ...pData.footerSettings }));
            if (Array.isArray(pData.socialLinks) && pData.socialLinks.length > 0) {
              setSocialLinks(pData.socialLinks.filter(s => s.status !== 'Inactive'));
            }
          }
        }

        if (active && partnerRes && partnerRes.ok) {
          const partData = await partnerRes.json();
          if (active && partData?.success) {
            const list = Array.isArray(partData.bureauContacts)
              ? partData.bureauContacts
              : Array.isArray(partData.bureaus)
                ? partData.bureaus
                : null;
            if (list !== null) {
              setBureauContacts(list);
            }
          }
        }
      } catch (_) {}
    };

    fetchFooterData();

    const handleFooterUpdate = (e) => {
      if (e?.detail) setFooterSettings(prev => ({ ...prev, ...e.detail }));
      else fetchFooterData();
    };

    const handleBureauUpdate = (e) => {
      if (Array.isArray(e?.detail?.bureaus)) setBureauContacts(e.detail.bureaus);
      else if (Array.isArray(e?.detail?.bureauContacts)) setBureauContacts(e.detail.bureauContacts);
      else fetchFooterData();
    };

    const handleSocialsUpdate = (e) => {
      if (e?.detail && Array.isArray(e.detail)) setSocialLinks(e.detail.filter(s => s.status !== 'Inactive'));
      else fetchFooterData();
    };

    window.addEventListener('pisa_footer_updated', handleFooterUpdate);
    window.addEventListener('pisa_bureau_contacts_updated', handleBureauUpdate);
    window.addEventListener('pisa_social_links_updated', handleSocialsUpdate);

    return () => {
      active = false;
      window.removeEventListener('pisa_footer_updated', handleFooterUpdate);
      window.removeEventListener('pisa_bureau_contacts_updated', handleBureauUpdate);
      window.removeEventListener('pisa_social_links_updated', handleSocialsUpdate);
    };
  }, []);

  return (
    <footer className="bg-slate-900 text-slate-300 text-xs border-t border-slate-800 pt-16 pb-28 md:pb-20">
      <div className="max-w-7xl mx-auto px-4 space-y-12">
        
        {/* Top Brand Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-12 border-b border-slate-800">
          
          {/* Brand Info & Mission Statement */}
          <div className="md:col-span-5 space-y-4">
            <Logo variant="dark" size="default" />

            <p className="text-xs text-slate-400 leading-relaxed max-w-md">
              {footerSettings.aboutText}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-300 font-semibold">
              <span className="flex items-center gap-1 text-amber-400">
                <Radio className="w-3.5 h-3.5" />
                Radio
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 text-red-400">
                <Tv className="w-3.5 h-3.5" />
                Television
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 text-emerald-400">
                <Globe className="w-3.5 h-3.5" />
                Digital Media
              </span>
              <span>•</span>
              <span className="text-slate-400">Specialized Print</span>
            </div>
          </div>

          {/* Regional Bureaus & Head Offices */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="text-xs font-black uppercase tracking-widest text-amber-400">
              Continental Bureau Network
            </h4>
            <div className="space-y-2 text-xs text-slate-300">
              {bureauContacts.length === 0 ? (
                <p className="text-slate-500 italic">No continental bureau addresses configured.</p>
              ) : (
                bureauContacts.map((b) => (
                  <div key={b.id || b.city || b.country} className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span>
                      <strong>{b.country || b.region || b.city}:</strong> {b.address || `${b.city || ''}${b.city && b.country ? ', ' : ''}${b.country || ''}`}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Encrypted Whistleblower Hotline */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-black uppercase tracking-widest text-red-400 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              <span>Encrypted Intelligence Tip Line</span>
            </h4>
            <p className="text-xs text-slate-400">
              For high-risk confidential disclosures, investigative tips, and verified leaks:
            </p>
            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1 font-mono text-[11px]">
              <div className="text-amber-400 font-bold">{footerSettings.hotlineEmail || 'Info@publicintelsecurity.africa'}</div>
              <div className="text-slate-300">{footerSettings.hotlinePhone || 'Signal / PGP: 09090001515'}</div>
            </div>
            <Link
              href="/eyewitness-reports"
              className="inline-flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300 font-bold"
            >
              <span>Submit Whistleblower Report</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

        </div>

        {/* Official Social Media Community Bar */}
        <div className="p-6 rounded-2xl bg-slate-950/70 border border-slate-800/80 flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center lg:text-left">
            <div className="flex items-center justify-center lg:justify-start gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse inline-block"></span>
              <h4 className="text-xs font-bold uppercase tracking-widest text-white">
                Official Intelligence Channels & Social Media ({socialLinks.length})
              </h4>
            </div>
            <p className="text-[11px] text-slate-400">
              Follow our breaking dispatches, field broadcasts, and executive discussions across verified platforms.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            {socialLinks.map((soc) => (
              <Link
                key={soc.id}
                href={soc.url}
                target="_blank"
                rel="noopener noreferrer"
                title={`${soc.platform} (${soc.handle}) - ${soc.category || 'Strategic Community'}`}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-amber-400 border border-slate-800 hover:border-amber-500/40 transition-all text-xs font-semibold group shadow-2xs hover:scale-105"
              >
                <span className="text-amber-400 group-hover:text-amber-300 transition-colors">
                  <SocialIcon platform={soc.platform} className="w-4 h-4" />
                </span>
                <span className="hidden sm:inline text-[11px]">{soc.platform}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Bottom Legal */}
        <div className="pt-8 border-t border-slate-800/80 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
          <div>
            &copy; {new Date().getFullYear()} <strong>{footerSettings.copyright}</strong>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-slate-400 font-medium">
            <Link href="/about" className="hover:text-amber-400">About the Production</Link>
            <span>•</span>
            <Link href="/partnership" className="hover:text-amber-400">Partnership Framework</Link>
            <span>•</span>
            <Link href="/contacts" className="hover:text-amber-400">Bureau Directory</Link>
            <span>•</span>
            <Link href="/coverage" className="hover:text-amber-400">Intelligence Wire</Link>
          </div>
        </div>

      </div>
    </footer>
  );
}
