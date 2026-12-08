'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Radio as RadioIcon, 
  Tv, 
  Headphones, 
  Calendar, 
  Play, 
  Pause,
  ArrowRight, 
  CheckCircle,
  ExternalLink
} from 'lucide-react';
import { RADIO_STREAM, PODCAST_EPISODES, TELEVISION_SHOWS, WEBINARS } from '@/lib/data/multimedia';
import { useRadio } from '@/context/RadioContext';
import { parseVideoUrl, parsePodcastUrl, normalizeMediaUrl } from '@/lib/utils/videoEmbed';

export default function MultimediaSection() {
  const [activeTab, setActiveTab] = useState('television');
  const [tvShows, setTvShows] = useState(TELEVISION_SHOWS);
  const [selectedTv, setSelectedTv] = useState(TELEVISION_SHOWS[0]);
  const [isTvPlaying, setIsTvPlaying] = useState(false);
  const [podcasts, setPodcasts] = useState(PODCAST_EPISODES);
  const [activePodcastEmbed, setActivePodcastEmbed] = useState(null);
  const { isPlaying, currentTrack, togglePlay, playLiveRadio } = useRadio();

  useEffect(() => {
    let mounted = true;
    const loadBroadcasts = async () => {
      try {
        const res = await fetch(`/api/broadcast-media?t=${Date.now()}`, { cache: 'no-store' });
        const data = await res.json();
        if (!mounted || !data?.success) return;
        if (Array.isArray(data.tvChannels) && data.tvChannels.length > 0) {
          setTvShows(data.tvChannels);
          setSelectedTv((prev) => data.tvChannels.find((x) => x.id === prev?.id) || data.tvChannels[0]);
        }
        if (Array.isArray(data.podcastShows) && data.podcastShows.length > 0) {
          setPodcasts(data.podcastShows);
        }
      } catch (_) {}
    };
    loadBroadcasts();
    const handleUpdate = () => loadBroadcasts();
    window.addEventListener('pisa_broadcast_media_updated', handleUpdate);
    let bc = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      bc = new BroadcastChannel('pisa_broadcast_media_channel');
      bc.onmessage = () => loadBroadcasts();
    }
    return () => {
      mounted = false;
      window.removeEventListener('pisa_broadcast_media_updated', handleUpdate);
      if (bc) bc.close();
    };
  }, []);

  return (
    <section className="py-10 sm:py-14 bg-slate-50 dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800 relative transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-4">
        
        {/* Section Header with Tabs */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 sm:pb-8 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-600 animate-pulse"></span>
              <span className="text-xs font-black uppercase tracking-widest text-amber-800 dark:text-amber-400">
                Multi-Platform Broadcast Network
              </span>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white font-serif mt-1">
              Public Intel Studio & Multimedia Hub
            </h2>
          </div>

          {/* Switcher Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs">
            <button
              onClick={() => setActiveTab('television')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                activeTab === 'television'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Tv className="w-3.5 h-3.5" />
              <span>Public Intel Television</span>
            </button>

            <button
              onClick={() => setActiveTab('radio')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                activeTab === 'radio'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <RadioIcon className="w-3.5 h-3.5" />
              <span>Live Radio</span>
            </button>

            <button
              onClick={() => setActiveTab('podcasts')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                activeTab === 'podcasts'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>Podcasts</span>
            </button>

            <button
              onClick={() => setActiveTab('webinars')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                activeTab === 'webinars'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Webinars</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Television */}
        {activeTab === 'television' && (() => {
          const activeTv = selectedTv || tvShows[0] || {};
          const rawTvUrl = activeTv.videoUrl || (/^https?:\/\//i.test(activeTv.joinLink || '') ? activeTv.joinLink : '');
          const parsedTv = parseVideoUrl(rawTvUrl, { autoplay: isTvPlaying });
          const extTvUrl = normalizeMediaUrl(
            /^https?:\/\//i.test(activeTv.joinLink || '') ? activeTv.joinLink : activeTv.videoUrl
          );

          return (
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start animate-in fade-in duration-300">
              <div className="lg:col-span-8 bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden shadow-md">
                <div className="relative aspect-video w-full bg-slate-900 group">
                  {isTvPlaying && parsedTv && !parsedTv.isExternalLink ? (
                    parsedTv.isEmbed ? (
                      <iframe
                        key={`${activeTv.id}-${parsedTv.src}`}
                        src={parsedTv.src}
                        title={activeTv.title || 'PI Television'}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                      />
                    ) : (
                      <video
                        key={`${activeTv.id}-${parsedTv.src}`}
                        src={parsedTv.src}
                        controls
                        autoPlay
                        playsInline
                        className="w-full h-full object-contain bg-black"
                      />
                    )
                  ) : (
                    <>
                      {activeTv.thumbnail ? (
                        <img
                          src={activeTv.thumbnail}
                          alt={activeTv.title || 'PI Television'}
                          className="w-full h-full object-cover opacity-55"
                        />
                      ) : (
                        <div className="w-full h-full bg-radial-[at_top_left] from-slate-900 via-slate-950 to-black" />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/55" />
                      <div className="absolute inset-0 bg-[linear-gradient(to_right,#eab3080c_1px,transparent_1px),linear-gradient(to_bottom,#eab3080c_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none" />

                      <div className="absolute top-4 left-5 right-5 z-10 flex items-center justify-between">
                        <span className="px-3 py-1 rounded bg-red-600 text-white font-bold text-xs uppercase tracking-widest flex items-center gap-1.5 shadow-md">
                          <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span>
                          {activeTv.status || 'PI-TV SATELLITE FEED'}
                        </span>
                        <span className="px-3 py-1 rounded bg-black/70 backdrop-blur-md text-white font-mono text-xs border border-white/10">
                          1080P HD BROADCAST
                        </span>
                      </div>

                      <div className="absolute inset-0 flex items-center justify-center z-20">
                        {parsedTv?.isExternalLink || (!parsedTv && /^https?:\/\//i.test(extTvUrl)) ? (
                          <a
                            href={extTvUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-6 py-3 rounded-full bg-red-600 hover:bg-red-700 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-2xl border-2 border-white/80 transition-transform hover:scale-105"
                          >
                            <Play className="w-5 h-5 fill-white" />
                            <span>Watch Broadcast</span>
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setIsTvPlaying(true)}
                            className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shadow-2xl pl-1 border-2 border-white/90 transition-transform hover:scale-110 cursor-pointer"
                            aria-label={`Play ${activeTv.title}`}
                          >
                            <Play className="w-8 h-8 fill-white" />
                          </button>
                        )}
                      </div>

                      <div className="absolute bottom-4 left-5 right-5 z-10 flex items-center justify-between text-xs text-white border-t border-white/15 pt-2.5">
                        <span className="font-semibold text-amber-400 font-mono truncate">{activeTv.platform || 'CHANNEL 01 // PI-TV'}</span>
                        <span className="font-mono text-slate-300 shrink-0">{activeTv.duration || 'LIVE'}</span>
                      </div>
                    </>
                  )}
                </div>

                <div className="p-6 md:p-8 space-y-3 bg-white dark:bg-slate-800/90">
                  <h3 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white font-serif">
                    {activeTv.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeTv.description}
                  </p>
                  <div className="pt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-700 text-xs">
                    <span className="text-amber-800 dark:text-amber-400 font-bold">{activeTv.broadcastTime || activeTv.scheduledTime}</span>
                    <div className="flex items-center gap-3">
                      {/^https?:\/\//i.test(extTvUrl) && (
                        <a
                          href={extTvUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold"
                        >
                          <span>Open Video Link</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <Link href="/television" className="text-slate-800 dark:text-slate-200 hover:text-amber-700 dark:hover:text-amber-400 font-bold flex items-center gap-1">
                        <span>View All TV Bulletins</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 space-y-4">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-600 dark:text-slate-400 pb-1">
                  Recent Broadcast Investigations
                </h4>

                {tvShows.slice(0, 4).map((tv) => {
                  const cardExtUrl = normalizeMediaUrl(
                    /^https?:\/\//i.test(tv.joinLink || '') ? tv.joinLink : tv.videoUrl
                  );
                  const isCurrent = activeTv.id === tv.id;
                  return (
                    <div
                      key={tv.id}
                      onClick={() => {
                        setSelectedTv(tv);
                        setIsTvPlaying(true);
                      }}
                      className={`p-4 rounded-xl bg-white dark:bg-slate-800/90 border transition-all flex flex-col justify-between group shadow-xs cursor-pointer ${
                        isCurrent
                          ? 'border-red-600 ring-1 ring-red-500/30'
                          : 'border-slate-200 dark:border-slate-700 hover:border-red-600 dark:hover:border-red-500'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono text-amber-700 dark:text-amber-400 mb-1.5">
                        <span className="flex items-center gap-1 font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
                          {tv.status || 'PI-TV'}
                        </span>
                        <span className="text-slate-400">{tv.duration}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-400 tracking-wider">
                          {tv.category || tv.platform || 'Broadcast'}
                        </span>
                        <h5 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors line-clamp-2 mt-1 font-serif">
                          {tv.title}
                        </h5>
                      </div>
                      <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="text-red-700 dark:text-red-400 font-bold flex items-center gap-1">
                          <Play className="w-3 h-3 fill-current" />
                          <span>{isCurrent ? 'Selected' : 'Watch Episode'}</span>
                        </span>
                        {/^https?:\/\//i.test(cardExtUrl) ? (
                          <a
                            href={cardExtUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-200 hover:text-red-600 font-bold"
                          >
                            <span>Open Link</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span>{tv.views || tv.scheduledTime}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Tab 2: Radio */}
        {activeTab === 'radio' && (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center animate-in fade-in duration-300">
            <div className="lg:col-span-7 bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 md:p-8 shadow-md relative overflow-hidden">
              <div className="flex items-center justify-between pb-6 border-b border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-amber-600 text-white flex items-center justify-center font-bold shadow-md">
                    <RadioIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-amber-800 dark:text-amber-400 block">
                      LIVE CONTINENTAL AUDIO STREAM
                    </span>
                    <h3 className="text-lg md:text-xl font-black text-slate-900 dark:text-white font-serif">
                      {RADIO_STREAM.stationName}
                    </h3>
                  </div>
                </div>

                <button
                  onClick={() => playLiveRadio()}
                  className="px-5 py-2.5 rounded-full bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-md transition-transform hover:scale-105"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>{isPlaying ? 'Audio Playing' : 'Start Live Stream'}</span>
                </button>
              </div>

              <div className="py-6 space-y-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">Current Program On-Air:</span>
                    <h4 className="text-base font-bold text-amber-900 dark:text-amber-400 mt-0.5">
                      {RADIO_STREAM.currentShow}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      Hosts: {RADIO_STREAM.currentHost}
                    </p>
                  </div>
                  <div className="text-right font-mono text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                    <span className="text-emerald-700 dark:text-emerald-400 font-bold block">{RADIO_STREAM.listenersCount.toLocaleString()}</span>
                    <span>Active Listeners</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2">
                  <span>Frequency: {RADIO_STREAM.frequency}</span>
                  <span className="text-amber-800 dark:text-amber-400 font-mono font-bold">{RADIO_STREAM.bitrate}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <Link href="/radio" className="text-xs text-amber-800 dark:text-amber-400 hover:text-amber-900 dark:hover:text-amber-300 font-bold flex items-center gap-1.5">
                  <span>View Full 24-Hour Broadcast Schedule</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-4 shadow-xs">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white border-b border-slate-200 dark:border-slate-700 pb-2">
                Today&apos;s Strategic Broadcast Lineup
              </h4>
              <div className="space-y-3">
                {RADIO_STREAM.schedule.slice(0, 4).map((item, i) => (
                  <div key={i} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700">
                    <div className="flex items-center justify-between text-[11px] font-mono text-amber-800 dark:text-amber-400 font-bold mb-1">
                      <span>{item.time}</span>
                      <span className="text-slate-400 dark:text-slate-500 font-normal">PROGRAM</span>
                    </div>
                    <h5 className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</h5>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">Host: {item.host}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Podcasts */}
        {activeTab === 'podcasts' && (
          <div className="mt-8 space-y-6 animate-in fade-in duration-300">
            {activePodcastEmbed && (
              <div className="p-4 rounded-2xl bg-slate-950 border border-amber-500/40 space-y-3">
                <div className="flex items-center justify-between text-xs text-white">
                  <span className="font-bold text-amber-400">Now Playing: {activePodcastEmbed.ep.title}</span>
                  <button
                    type="button"
                    onClick={() => setActivePodcastEmbed(null)}
                    className="px-2.5 py-1 rounded bg-white/10 hover:bg-red-600 text-white font-bold"
                  >
                    Close
                  </button>
                </div>
                <div className={activePodcastEmbed.parsed.type === 'spotify' ? 'w-full h-[152px]' : 'relative aspect-video w-full rounded-xl overflow-hidden bg-black'}>
                  <iframe
                    src={activePodcastEmbed.parsed.src}
                    title={activePodcastEmbed.ep.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {podcasts.map((ep) => {
                const parsedPod = parsePodcastUrl(ep.audioUrl || ep.platformLink || ep.joinLink);
                const extPodUrl = normalizeMediaUrl(ep.platformLink || ep.joinLink || ep.audioUrl);
                const isEpPlaying =
                  (isPlaying && (currentTrack?.url === parsedPod?.src || currentTrack?.title === ep.title)) ||
                  activePodcastEmbed?.ep?.id === ep.id;

                return (
                  <div
                    key={ep.id}
                    className="p-5 rounded-2xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 hover:border-amber-600 dark:hover:border-amber-500 transition-all flex flex-col justify-between shadow-xs hover:shadow-md group"
                  >
                    <div>
                      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-radial-[at_top_left] from-slate-900 to-black mb-4 flex flex-col justify-between border border-amber-600/30 select-none">
                        {ep.coverImage ? (
                          <img src={ep.coverImage} alt={ep.title} className="w-full h-full object-cover opacity-80" />
                        ) : (
                          <div className="p-4 flex flex-col justify-between h-full">
                            <div className="flex items-center justify-between text-[9px] font-mono">
                              <span className="px-2 py-0.5 rounded bg-amber-950/80 text-amber-400 border border-amber-500/30 font-bold">
                                {ep.episodeNumber || 'PODCAST'}
                              </span>
                              <span className="text-slate-400">{ep.duration}</span>
                            </div>
                            <div className="text-center my-auto py-2">
                              <Headphones className="w-6 h-6 text-amber-500/80 mx-auto mb-2" />
                              <div className="text-[10px] font-black uppercase tracking-wider text-white font-mono leading-tight">
                                STRATEGIC PODCAST
                              </div>
                            </div>
                            <div className="text-[8px] font-mono text-amber-500/80 text-center border-t border-slate-800 pt-1">
                              AUDIO BRIEFING
                            </div>
                          </div>
                        )}
                      </div>

                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {ep.showName}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-amber-800 dark:group-hover:text-amber-400 transition-colors line-clamp-2 mt-1 leading-snug font-serif">
                        {ep.title}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mt-2">
                        {ep.description || ep.summary}
                      </p>
                    </div>

                    <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between gap-2">
                      {parsedPod && !parsedPod.isExternalLink ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (parsedPod.isDirectAudio) {
                              togglePlay({
                                title: ep.title,
                                subtitle: ep.showName || 'Public Intel Podcast',
                                host: ep.host,
                                url: parsedPod.src,
                                fallbackUrl: parsedPod.src,
                                isLiveStream: false
                              });
                            } else if (parsedPod.isEmbed) {
                              setActivePodcastEmbed({ ep, parsed: parsedPod });
                            }
                          }}
                          className="p-2 rounded-full bg-amber-600 hover:bg-amber-700 text-white font-bold transition-transform hover:scale-110 shadow-xs cursor-pointer"
                          title={isEpPlaying ? 'Pause Episode' : 'Play Episode'}
                        >
                          {isEpPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white ml-0.5" />}
                        </button>
                      ) : null}

                      {/^https?:\/\//i.test(extPodUrl) ? (
                        <a
                          href={extPodUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-400 hover:underline"
                        >
                          <span>Open Link</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                          {ep.downloads || '1.2k+'} listens
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 4: Webinars */}
        {activeTab === 'webinars' && (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8 animate-in fade-in duration-300">
            {WEBINARS.map((web) => (
              <div
                key={web.id}
                className="rounded-2xl bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 hover:border-amber-600 dark:hover:border-amber-500 p-6 md:p-8 flex flex-col justify-between shadow-xs hover:shadow-md transition-all"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-3">
                    <span className="px-3 py-1 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-400 font-bold uppercase tracking-wider border border-amber-200 dark:border-amber-800">
                      {web.status}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 font-mono font-medium">{web.date} • {web.time}</span>
                  </div>

                  <h3 className="text-lg md:text-xl font-bold text-slate-900 dark:text-white font-serif leading-snug">
                    {web.title}
                  </h3>

                  <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 space-y-2">
                    <h5 className="text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Key Topics Covered:
                    </h5>
                    <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                      {web.keyTopics.map((topic, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span>{topic}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-4 text-xs text-slate-600 dark:text-slate-400">
                    <span>Keynote Lead: </span>
                    <span className="text-slate-900 dark:text-white font-bold">{web.leadSpeaker}</span>
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <span className="text-xs text-amber-800 dark:text-amber-400 font-bold">{web.fee}</span>
                  <Link
                    href="/webinars"
                    className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-transform hover:scale-105 shadow-xs"
                  >
                    <span>Reserve Seat / Register</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </section>
  );
}
