'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Sparkles, Quote, ArrowRight, Shield } from 'lucide-react';
import { WOMEN_IN_SECURITY } from '@/lib/data/womenInSecurity';

export default function WomenInSecuritySpotlight() {
  const [leaders, setLeaders] = useState([]);

  useEffect(() => {
    let mounted = true;
    const fetchProfiles = async () => {
      try {
        const res = await fetch('/api/women-in-security', { cache: 'no-store' });
        const data = await res.json();
        if (mounted && data?.success && Array.isArray(data.profiles)) {
          setLeaders(data.profiles);
        }
      } catch (_) {}
    };
    fetchProfiles();
    const handleUpdate = () => fetchProfiles();
    window.addEventListener('pisa_women_in_security_updated', handleUpdate);
    return () => {
      mounted = false;
      window.removeEventListener('pisa_women_in_security_updated', handleUpdate);
    };
  }, []);

  const spotlightLeaders = leaders.slice(0, 3);
  if (spotlightLeaders.length === 0) return null;

  return (
    <section className="py-10 sm:py-14 px-3 sm:px-4 max-w-7xl mx-auto bg-white dark:bg-slate-950 transition-colors">
      {/* Section Title */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 sm:pb-8 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-700 dark:text-amber-400" />
            <span className="text-xs font-black uppercase tracking-widest text-amber-800 dark:text-amber-400">
              Leadership & Peace Architecture
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white font-serif mt-1">
            Women in Security Leadership Forum
          </h2>
          <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Spotlighting female defense strategists, cyber directors, forensic scientists, and peace mediators reshaping Africa&apos;s defense landscape.
          </p>
        </div>

        <Link
          href="/women-in-security"
          className="inline-flex items-center gap-2 text-xs text-amber-800 dark:text-amber-400 hover:text-amber-900 dark:hover:text-amber-300 font-bold uppercase tracking-wider transition-colors"
        >
          <span>Explore All Profiles & Directory</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Grid of Leaders */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
        {spotlightLeaders.map((leader, idx) => (
          <div
            key={leader.id || idx}
            className="group rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-600 dark:hover:border-amber-500 p-5 sm:p-6 flex flex-col justify-between shadow-xs hover:shadow-md transition-all duration-300 hover:-translate-y-1"
          >
            <div>
              {/* Enlarged Leader Profile Image Section */}
              <div className="mb-5 space-y-3">
                <div className="relative h-56 sm:h-64 w-full rounded-2xl overflow-hidden bg-slate-900 border-2 border-amber-500/40 shadow-md">
                  {(leader.imageUrl || leader.image) ? (
                    <img
                      src={leader.imageUrl || leader.image}
                      alt={leader.name || 'Woman Leader'}
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-amber-950 text-amber-400">
                      <Shield className="w-14 h-14 mb-2 opacity-80" />
                      <span className="text-lg font-black font-serif tracking-wider">
                        {leader.name ? leader.name.charAt(0) : 'W'}
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3.5 flex items-end justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-bold uppercase tracking-wider shadow-xs">
                      {leader.country}
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors leading-snug font-serif">
                    {leader.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 font-medium mt-0.5">
                    {leader.organization || leader.titleAndRole || leader.title}
                  </p>
                </div>
              </div>

              {/* Quote */}
              <div className="relative p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 mb-4">
                <Quote className="w-5 h-5 text-amber-600/30 dark:text-amber-400/20 absolute top-2 right-2" />
                <p className="text-xs text-slate-800 dark:text-slate-200 italic leading-relaxed font-medium">
                  &ldquo;{leader.featuredQuote || leader.bio?.slice(0, 140) + '...'}&rdquo;
                </p>
              </div>

              {/* Bio summary */}
              <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed">
                {leader.bio}
              </p>
            </div>

            {/* Bottom */}
            <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="text-amber-800 dark:text-amber-400 font-mono text-[11px] font-bold truncate max-w-[170px]">
                {leader.specialization || leader.titleAndRole || 'Defense Strategist'}
              </span>
              <Link
                href="/women-in-security"
                className="text-slate-700 dark:text-slate-300 hover:text-amber-800 dark:hover:text-amber-400 font-bold flex items-center gap-1 transition-colors"
              >
                <span>Profile</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
