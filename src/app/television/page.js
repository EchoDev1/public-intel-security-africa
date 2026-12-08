'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Tv, Play, ExternalLink, Radio, Clock, Film, Search } from 'lucide-react';
import { TELEVISION_SHOWS } from '@/lib/data/multimedia';
import { parseVideoUrl, normalizeMediaUrl } from '@/lib/utils/videoEmbed';

function getExternalWatchUrl(tv) {
  const join = normalizeMediaUrl(tv?.joinLink);
  if (join && /^https?:\/\//i.test(join)) return join;
  const video = normalizeMediaUrl(tv?.videoUrl);
  if (video && /^https?:\/\//i.test(video)) return video;
  return '';
}

export default function TelevisionPage() {
  const [shows, setShows] = useState(TELEVISION_SHOWS);
  const [selectedVideo, setSelectedVideo] = useState(TELEVISION_SHOWS[0]);
  const [isPlayingActive, setIsPlayingActive] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let mounted = true;
    const loadTv = async () => {
      try {
        const res = await fetch(`/api/broadcast-media?t=${Date.now()}`, { cache: 'no-store' });
        const data = await res.json();
        if (mounted && data?.success && Array.isArray(data.tvChannels) && data.tvChannels.length > 0) {
          setShows(data.tvChannels);
          setSelectedVideo((prev) => data.tvChannels.find((x) => x.id === prev?.id) || data.tvChannels[0]);
        }
      } catch (_) {}
    };
    loadTv();
    const handleUpdate = () => loadTv();
    window.addEventListener('pisa_broadcast_media_updated', handleUpdate);
    let bc = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      bc = new BroadcastChannel('pisa_broadcast_media_channel');
      bc.onmessage = () => loadTv();
    }
    return () => {
      mounted = false;
      window.removeEventListener('pisa_broadcast_media_updated', handleUpdate);
      if (bc) bc.close();
    };
  }, []);

  const filteredShows = useMemo(() => {
    return shows.filter((tv) => {
      const matchesStatus =
        statusFilter === 'All' ||
        (tv.status || 'Live Now').toLowerCase().includes(statusFilter.toLowerCase());
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (tv.title || '').toLowerCase().includes(q) ||
        (tv.description || '').toLowerCase().includes(q) ||
        (tv.category || tv.platform || '').toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [shows, statusFilter, searchQuery]);

  const activeVideo = selectedVideo || shows[0] || {};
  const primaryMediaUrl = activeVideo.videoUrl || ( /^https?:\/\//i.test(activeVideo.joinLink || '') ? activeVideo.joinLink : '' );
  const parsedVideo = parseVideoUrl(primaryMediaUrl, { autoplay: isPlayingActive });
  const externalWatchUrl = getExternalWatchUrl(activeVideo);

  const handleSelectAndPlay = (tv) => {
    setSelectedVideo(tv);
    setIsPlayingActive(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleMainPlayClick = () => {
    if (parsedVideo && !parsedVideo.isExternalLink) {
      setIsPlayingActive(true);
      return;
    }
    if (externalWatchUrl) {
      window.open(externalWatchUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    setIsPlayingActive(true);
  };

  return (
    <div className="py-10 sm:py-12 px-4 max-w-7xl mx-auto space-y-10 bg-white dark:bg-slate-950 transition-colors">

      {/* Main Broadcast Studio Player */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded bg-red-600 text-white font-bold text-xs uppercase tracking-widest flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span>
              {activeVideo.status || 'PI-TV LIVE'}
            </span>
            <span className="text-xs text-slate-600 dark:text-slate-400 font-mono hidden sm:inline font-semibold">
              Continental Defense &amp; Strategic Television Network
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-amber-800 dark:text-amber-400 font-mono font-bold">
              HD 1080p Broadcast
            </span>
            {externalWatchUrl && (
              <a
                href={externalWatchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase tracking-wider shadow-xs transition-colors"
              >
                <span>Open Broadcast Link</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Video Theatre Frame */}
        <div className="relative aspect-video w-full rounded-3xl overflow-hidden bg-slate-950 border border-slate-300 dark:border-slate-800 shadow-2xl">
          {isPlayingActive && parsedVideo && !parsedVideo.isExternalLink ? (
            parsedVideo.isEmbed ? (
              <iframe
                key={`${activeVideo.id}-${parsedVideo.src}`}
                src={parsedVideo.src}
                title={activeVideo.title || 'PI Television Broadcast'}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            ) : (
              <video
                key={`${activeVideo.id}-${parsedVideo.src}`}
                src={parsedVideo.src}
                controls
                autoPlay
                playsInline
                className="w-full h-full object-contain bg-black"
              >
                Your browser does not support video playback.
              </video>
            )
          ) : (
            <div className="relative w-full h-full">
              {/* Thumbnail or Studio Backdrop */}
              {activeVideo.thumbnail ? (
                <img
                  src={activeVideo.thumbnail}
                  alt={activeVideo.title || 'Broadcast'}
                  className="w-full h-full object-cover opacity-55"
                />
              ) : (
                <div className="w-full h-full bg-radial-[at_top_left] from-slate-900 via-slate-950 to-black" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/60" />
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#eab3080c_1px,transparent_1px),linear-gradient(to_bottom,#eab3080c_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

              <div className="absolute top-5 left-6 right-6 flex items-center justify-between z-10">
                <span className="px-3 py-1 rounded bg-red-600 text-white font-bold text-xs uppercase tracking-widest flex items-center gap-1.5 shadow-md">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span>
                  PI-TV BROADCAST STUDIO
                </span>
                <span className="text-xs font-mono text-amber-400 hidden sm:inline">
                  {activeVideo.platform || 'OFFICIAL MEDIA CHANNEL'}
                </span>
              </div>

              {/* Center Play Action */}
              <div className="absolute inset-0 flex flex-col items-center justify-center z-20 px-4 text-center">
                {parsedVideo?.isExternalLink || (!parsedVideo && externalWatchUrl) ? (
                  <a
                    href={externalWatchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-7 py-4 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-black text-sm uppercase tracking-wider flex items-center gap-3 shadow-2xl transition-transform hover:scale-105 border-2 border-white/80"
                  >
                    <Play className="w-6 h-6 fill-white" />
                    <span>Watch External Broadcast</span>
                    <ExternalLink className="w-5 h-5" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={handleMainPlayClick}
                    className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shadow-2xl transition-transform hover:scale-110 pl-1 border-4 border-white cursor-pointer"
                    aria-label={`Play ${activeVideo.title}`}
                  >
                    <Play className="w-10 h-10 fill-white" />
                  </button>
                )}
                {!parsedVideo && !externalWatchUrl && (
                  <span className="mt-3 text-xs font-mono text-amber-300 bg-black/70 px-3 py-1 rounded-full">
                    Standby Feed — Select a scheduled broadcast below
                  </span>
                )}
              </div>

              {/* Bottom Title Overlay */}
              <div className="absolute bottom-5 left-6 right-6 flex flex-col md:flex-row md:items-end justify-between gap-4 z-10">
                <div className="max-w-2xl space-y-1.5">
                  <span className="px-2.5 py-0.5 rounded bg-amber-600 text-white text-[10px] font-bold uppercase tracking-wider inline-block">
                    {activeVideo.category || activeVideo.platform || 'Special Broadcast'}
                  </span>
                  <h1 className="text-xl md:text-3xl font-black text-white font-serif leading-tight">
                    {activeVideo.title}
                  </h1>
                </div>

                <div className="text-left md:text-right text-xs font-mono text-slate-200 shrink-0">
                  <span className="text-amber-300 block font-bold">{activeVideo.broadcastTime || activeVideo.scheduledTime}</span>
                  <span>{activeVideo.views || activeVideo.duration}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Now Playing Bar & Overview */}
        <div className="p-5 sm:p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-red-600" />
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white">
                {activeVideo.title}
              </h3>
            </div>
            <p className="text-xs md:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
              {activeVideo.description || 'Continental strategic television briefing and investigative broadcast.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {parsedVideo && !parsedVideo.isExternalLink && !isPlayingActive && (
              <button
                type="button"
                onClick={() => setIsPlayingActive(true)}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Play Now</span>
              </button>
            )}
            {externalWatchUrl && (
              <a
                href={externalWatchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-amber-700 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-colors"
              >
                <span>Watch Source Link</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Broadcast Programs Catalog */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white font-serif flex items-center gap-2">
            <Tv className="w-5 h-5 text-red-600" />
            <span>Public Intel Television Episodes &amp; Documentaries</span>
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search broadcasts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
              />
            </div>
            {['All', 'Live', 'Upcoming', 'Archive'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  statusFilter === tab
                    ? 'bg-red-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredShows.map((tv) => {
            const tvExtUrl = getExternalWatchUrl(tv);
            const isSelected = activeVideo?.id === tv.id;
            return (
              <div
                key={tv.id}
                onClick={() => handleSelectAndPlay(tv)}
                className={`group cursor-pointer rounded-2xl bg-white dark:bg-slate-900 border p-4 flex flex-col justify-between shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1 ${
                  isSelected
                    ? 'border-red-600 ring-2 ring-red-500/20'
                    : 'border-slate-200 dark:border-slate-800 hover:border-red-600'
                }`}
              >
                <div>
                  <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-950 mb-3 border border-slate-800 select-none">
                    {tv.thumbnail ? (
                      <img
                        src={tv.thumbnail}
                        alt={tv.title}
                        className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-radial-[at_top_left] from-slate-900 to-black" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/40" />

                    <div className="absolute top-2 left-2 right-2 flex items-center justify-between text-[9px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-red-600 text-white font-bold uppercase text-[9px]">
                        {tv.status || tv.category || tv.platform || 'Broadcast'}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-black/70 text-slate-200 flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        {tv.duration || '30 mins'}
                      </span>
                    </div>

                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-11 h-11 rounded-full bg-red-600/90 group-hover:bg-red-600 text-white flex items-center justify-center shadow-lg transition-transform group-hover:scale-110 pl-0.5 border-2 border-white/80">
                        <Play className="w-5 h-5 fill-white" />
                      </div>
                    </div>

                    <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[8px] text-slate-300 font-mono">
                      <span className="flex items-center gap-1">
                        <Film className="w-2.5 h-2.5 text-amber-400" />
                        {tv.platform || 'PI-TV'}
                      </span>
                      {isSelected && <span className="text-amber-400 font-bold">NOW SELECTED</span>}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
                      <span>{tv.broadcastTime || tv.scheduledTime}</span>
                      <span className="text-amber-800 dark:text-amber-400 font-bold">{tv.views || tv.duration}</span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 dark:text-white font-serif leading-snug group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors line-clamp-2">
                      {tv.title}
                    </h3>

                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {tv.description}
                    </p>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs font-bold">
                  <span className="text-red-700 dark:text-red-400 flex items-center gap-1">
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{isSelected ? 'Playing in Studio' : 'Watch Stream'}</span>
                  </span>

                  {tvExtUrl && (
                    <a
                      href={tvExtUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-red-600 hover:text-white text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      <span>Open Link</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
