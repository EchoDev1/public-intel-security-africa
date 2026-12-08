import React from 'react';
import Link from 'next/link';
import { Sparkles, CheckCircle2, ArrowRight, Shield } from 'lucide-react';
import { WOMEN_IN_SECURITY } from '@/lib/data/womenInSecurity';
import { getContent } from '@/lib/contentStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata = {
  title: 'Women in Security & Peacebuilding Network',
  description:
    'Championing female military commanders, cyber forensics experts, and strategic negotiators advancing peace and security architectures across Africa.',
  alternates: {
    canonical: '/women-in-security',
  },
  openGraph: {
    title: 'Women in Security & Peacebuilding Network | Public Intel Africa',
    description:
      'Spotlighting female defense leaders, forensic specialists, and policy architects in Africa.',
    url: '/women-in-security',
  },
};

export default async function WomenInSecurityPage() {
  let dynamicProfiles = WOMEN_IN_SECURITY;
  try {
    dynamicProfiles = await getContent('women_in_security', WOMEN_IN_SECURITY);
  } catch (_) {}
  const profiles = Array.isArray(dynamicProfiles) ? dynamicProfiles : WOMEN_IN_SECURITY;

  return (
    <div className="py-12 px-4 max-w-7xl mx-auto space-y-12 bg-white">
      
      {/* Header Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-slate-50 border border-slate-200 p-8 md:p-14 shadow-sm">
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold uppercase tracking-widest border border-amber-300">
            <Sparkles className="w-3.5 h-3.5 text-amber-700" />
            <span>UNSCR 1325 & Strategic Leadership</span>
          </div>

          <h1 className="text-3xl md:text-5xl font-black text-slate-900 font-serif leading-tight">
            Women in Security & Peacebuilding Network
          </h1>

          <p className="text-sm md:text-base text-slate-600 leading-relaxed font-medium">
            Honoring and empowering female defense commanders, intelligence analysts, maritime directors, forensic scientists, and grassroots peace negotiators transforming African security.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-mono text-slate-500 font-semibold">
            <span>Leadership Profiles</span>
            <span>•</span>
            <span>Executive Mentorship</span>
            <span>•</span>
            <span className="text-amber-800">Annual Summit 2026</span>
          </div>
        </div>
      </div>

      {/* Directory of Women Leaders */}
      <section className="space-y-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <h2 className="text-xl font-bold text-slate-900 font-serif">
            Distinguished Security Pioneers & Strategists
          </h2>
          <span className="text-xs text-slate-500 font-mono font-medium">
            {profiles.length} Leaders Profiled
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {profiles.map((leader, idx) => {
            const achievements = Array.isArray(leader.achievements) 
              ? leader.achievements 
              : (typeof leader.achievements === 'string' && leader.achievements.trim() 
                  ? leader.achievements.split('\n').filter(Boolean) 
                  : []);

            return (
              <div
                key={leader.id || idx}
                className="rounded-3xl bg-white border border-slate-200 hover:border-amber-600 p-6 md:p-8 flex flex-col justify-between shadow-sm hover:shadow-md transition-all"
              >
                <div className="space-y-5">
                  {/* Enlarged Profile Portrait Section */}
                  <div className="relative h-64 sm:h-72 w-full rounded-2xl overflow-hidden bg-slate-900 border-2 border-amber-500/40 shadow-md">
                    {(leader.imageUrl || leader.image) ? (
                      <img
                        src={leader.imageUrl || leader.image}
                        alt={leader.name || 'Woman Leader'}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-amber-950 text-amber-400">
                        <Shield className="w-16 h-16 mb-2 opacity-80" />
                        <span className="text-xl font-black font-serif">
                          {leader.name ? leader.name.charAt(0) : 'W'}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-4">
                      <span className="inline-block px-3 py-1 rounded-full bg-amber-600 text-white text-[10px] font-bold uppercase tracking-wider">
                        {leader.country} • {leader.specialization || 'Strategic Security'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg md:text-xl font-bold text-slate-900 font-serif">
                      {leader.name}
                    </h3>
                    <p className="text-xs text-slate-600 font-medium mt-0.5">{leader.title || leader.titleAndRole}</p>
                    <p className="text-xs text-slate-500 font-semibold">{leader.organization}</p>
                  </div>

                  {leader.featuredQuote && (
                    <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-slate-800 italic font-medium">
                      &ldquo;{leader.featuredQuote}&rdquo;
                    </div>
                  )}

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {leader.bio}
                  </p>

                  {achievements.length > 0 && (
                    <div className="space-y-1.5 pt-2">
                      <h5 className="text-[11px] font-black uppercase tracking-wider text-slate-700">
                        Key Career Breakthroughs:
                      </h5>
                      <ul className="space-y-1 text-xs text-slate-700 font-medium">
                        {achievements.map((ach, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{ach}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="pt-6 mt-6 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-mono">Specialist Fellow</span>
                  <Link
                    href="/contacts"
                    className="text-amber-800 hover:text-amber-900 font-bold flex items-center gap-1"
                  >
                    <span>Request Keynote / Inquiry</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

    </div>
  );
}
