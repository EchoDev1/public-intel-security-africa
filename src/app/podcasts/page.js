'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Headphones, Play, Pause, ExternalLink, Search, Mic, X } from 'lucide-react';
import { PODCAST_EPISODES } from '@/lib/data/multimedia';
import { useRadio } from '@/context/RadioContext';
import { parsePodcastUrl, normalizeMediaUrl } from '@/lib/utils/videoEmbed';

function getExternalPodcastLink(ep) {
  const platform = normalizeMediaUrl(ep?.platformLink);
  if (platform && /^https?:\/\//i.test(platform)) return platform;
  const join = normalizeMediaUrl(ep?.joinLink);
  if (join && /^https?:\/\//i.test(join)) return join;
  const audio = normalizeMediaUrl(ep?.audioUrl);
  if (audio && /^https?:\/\//i.test(audio)) return audio;
  return '';
}

export default function PodcastsPage() {
  const { togglePlay, currentTrack, isPlaying } = useRadio();
  const [podcasts, setPodcasts] = useState(PODCAST_EPISODES);
  const [activeEmbedEp, setActiveEmbedEp] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let mounted = true;
    const loadPodcasts = async () => {
      try {
        const res = await fetch(`/api/broadcast-media?t=${Date.now()}`, { cache: 'no-store' });
        const data = await res.json();
        if (mounted && data?.success && Array.isArray(data.podcastShows) && data.podcastShows.length > 0) {
          setPodcasts(data.podcastShows);
        }
      } catch (_) {}
    };
    loadPodcasts();
    const handleUpdate = () => loadPodcasts();
    window.addEventListener('pisa_broadcast_media_updated', handleUpdate);
    let bc = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      bc = new BroadcastChannel('pisa_broadcast_media_channel');
      bc.onmessage = () => loadPodcasts();
    }
    return () => {
      mounted = false;
      window.removeEventListener('pisa_broadcast_media_updated', handleUpdate);
      if (bc) bc.close();
    };
  }, []);

  const filteredPodcasts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return podcasts;
    return podcasts.filter((ep) =>
      (ep.title || '').toLowerCase().includes(q) ||
      (ep.showName || '').toLowerCase().includes(q) ||
      (ep.host || '').toLowerCase().includes(q) ||
      (ep.description || ep.summary || '').toLowerCase().includes(q)
    );
  }, [podcasts, searchQuery]);

  const handleListen = (ep) => {
    const parsed = parsePodcastUrl(ep.audioUrl || ep.platformLink || ep.joinLink);
    if (!parsed) return;

    if (parsed.isDirectAudio) {
      setActiveEmbedEp(null);
      togglePlay({
        title: ep.title,
        subtitle: ep.showName || 'Public Intel Podcast',
        host: ep.host,
        url: parsed.src,
        fallbackUrl: parsed.src,
        isLiveStream: false,
      });
      return;
    }

    if (parsed.isEmbed) {
      setActiveEmbedEp({ ep, parsed });
      return;
    }

    if (parsed.isExternalLink) {
      window.open(parsed.src, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="py-10 sm:py-12 px-4 max-w-7xl mx-auto space-y-10 bg-white dark:bg-slate-950 transition-colors">

      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold uppercase tracking-widest">
          <Headphones className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
          <span>Strategic Audio Dispatches</span>
        </div>
        <h1 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white font-serif">
          Public Intel Security Africa Podcast Network
        </h1>
        <p className="text-sm md:text-base text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
          Deep-dive investigative audio shows featuring unvarnished discussions with frontline defense correspondents, cybersecurity incident commanders, intelligence officers, and peacebuilders.
        </p>

        {/* Search */}
        <div className="pt-2 max-w-md mx-auto relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 mt-1" />
          <input
            type="text"
            placeholder="Search podcast episodes, hosts, or topics..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
          />
        </div>
      </div>

      {/* Inline Embed Player (when a YouTube / Spotify / Vimeo podcast is active) */}
      {activeEmbedEp && (
        <div className="rounded-3xl bg-slate-950 border border-amber-500/40 p-5 sm:p-6 space-y-4 shadow-2xl">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 text-white">
              <Mic className="w-4 h-4 text-amber-400" />
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 block">
                  NOW PLAYING PODCAST
                </span>
                <h3 className="text-sm sm:text-base font-bold font-serif">{activeEmbedEp.ep.title}</h3>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveEmbedEp(null)}
              className="p-2 rounded-full bg-white/10 hover:bg-red-600 text-white transition-colors"
              aria-label="Close player"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className={activeEmbedEp.parsed.type === 'spotify' ? 'w-full h-[152px]' : 'relative aspect-video w-full rounded-2xl overflow-hidden bg-black'}>
            <iframe
              src={activeEmbedEp.parsed.src}
              title={activeEmbedEp.ep.title}
              className="w-full h-full border-0 rounded-xl"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </div>
      )}

      {/* Episodes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {filteredPodcasts.map((ep) => {
          const parsed = parsePodcastUrl(ep.audioUrl || ep.platformLink || ep.joinLink);
          const externalUrl = getExternalPodcastLink(ep);
          const isThisPlaying =
            (isPlaying && (currentTrack?.url === parsed?.src || currentTrack?.title === ep.title)) ||
            activeEmbedEp?.ep?.id === ep.id;

          return (
            <div
              key={ep.id}
              className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-600 p-6 md:p-8 flex flex-col justify-between shadow-sm hover:shadow-md transition-all"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="relative w-20 h-20 rounded-2xl overflow-hidden bg-slate-950 shrink-0 border border-amber-600/30 flex flex-col items-center justify-center text-center select-none">
                    {ep.coverImage ? (
                      <img src={ep.coverImage} alt={ep.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="p-1 flex flex-col items-center">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse mb-0.5"></span>
                        <span className="text-[7px] font-black uppercase tracking-tight text-amber-300 font-mono leading-tight">
                          STRATEGIC<br />PODCAST
                        </span>
                      </div>
                    )}
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                      {ep.showName || 'Strategic Podcast'} • {ep.episodeNumber || 'Exclusive Episode'}
                    </span>
                    <h2 className="text-base md:text-lg font-bold text-slate-900 dark:text-white leading-snug font-serif">
                      {ep.title}
                    </h2>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-1 block font-medium">
                      {ep.publishDate || ep.date || 'Recent Broadcast'} • {ep.duration || '45 mins'}
                    </span>
                  </div>
                </div>

                <p className="text-xs md:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {ep.description || ep.summary}
                </p>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                  <div>Host: <strong className="text-slate-900 dark:text-white">{ep.host}</strong></div>
                  {ep.guest && (
                    <div>Special Guest: <strong className="text-amber-900 dark:text-amber-400">{ep.guest}</strong></div>
                  )}
                </div>

                {/* Native inline audio bar for direct audio files */}
                {parsed?.isDirectAudio && (
                  <audio controls preload="metadata" src={parsed.src} className="w-full h-9 rounded-lg accent-amber-600">
                    Your browser does not support audio playback.
                  </audio>
                )}
              </div>

              <div className="pt-6 mt-6 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {parsed && !parsed.isExternalLink ? (
                    <button
                      type="button"
                      onClick={() => handleListen(ep)}
                      className="px-5 py-2.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-transform hover:scale-105 shadow-sm cursor-pointer"
                    >
                      {isThisPlaying ? (
                        <>
                          <Pause className="w-4 h-4 fill-white" />
                          <span>{parsed.isEmbed ? 'Playing Below/Above' : 'Pause Episode'}</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 fill-white" />
                          <span>Listen Now</span>
                        </>
                      )}
                    </button>
                  ) : null}

                  {externalUrl && (
                    <a
                      href={externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-colors ${
                        parsed && !parsed.isExternalLink
                          ? 'bg-slate-100 dark:bg-slate-800 hover:bg-amber-700 hover:text-white text-slate-800 dark:text-slate-200'
                          : 'bg-amber-700 hover:bg-amber-800 text-white shadow-sm'
                      }`}
                    >
                      <span>{parsed?.isExternalLink ? 'Listen on Platform' : 'Open Link'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono font-medium">
                  {ep.downloads || '1.2k+'} Total Listens
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
