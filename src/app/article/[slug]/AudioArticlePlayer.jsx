'use client';

import React, { useRef, useState } from 'react';
import { Volume2, Play, Pause, ExternalLink, AlertCircle } from 'lucide-react';
import { parsePodcastUrl, normalizeMediaUrl } from '@/lib/utils/videoEmbed';

function AudioArticlePlayerInner({ readTime, normalizedAudio, audioCaption }) {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasError, setHasError] = useState(false);

  const parsed = parsePodcastUrl(normalizedAudio);
  const isWebEmbed = Boolean(parsed && parsed.isEmbed);
  const isExternalOnly = Boolean(
    parsed &&
    parsed.isExternalLink &&
    /youtube\.com|youtu\.be|spotify\.com|soundcloud\.com|apple\.com\/.*podcast/i.test(normalizedAudio)
  );

  const handleTogglePlay = async () => {
    const el = audioRef.current;
    if (!el) return;
    setHasError(false);

    if (!el.paused) {
      el.pause();
      setIsPlaying(false);
      return;
    }

    try {
      await el.play();
      setIsPlaying(true);
    } catch (_) {
      setHasError(true);
      setIsPlaying(false);
    }
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-amber-500/40 space-y-3 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 font-bold">
            <Volume2 className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-black tracking-widest text-amber-800 dark:text-amber-400 block">
              AUDIO INTELLIGENCE BRIEFING
            </span>
            <h4 className="text-xs md:text-sm font-bold text-slate-900 dark:text-white font-serif">
              {audioCaption || `Listen to the Official Audio Briefing (${readTime})`}
            </h4>
          </div>
        </div>

        {!isWebEmbed && !isExternalOnly ? (
          <button
            type="button"
            onClick={handleTogglePlay}
            className="px-4 py-2 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-transform hover:scale-105 active:scale-95 shadow-sm cursor-pointer shrink-0"
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4 fill-white" />
                <span>Pause Briefing</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-white ml-0.5" />
                <span>Play Audio Brief</span>
              </>
            )}
          </button>
        ) : (
          <a
            href={normalizedAudio}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm shrink-0"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Open Audio Link</span>
          </a>
        )}
      </div>

      {/* Direct Audio Element for Instant Synchronized Playback */}
      {!isWebEmbed && !isExternalOnly && (
        <audio
          ref={audioRef}
          src={normalizedAudio}
          controls
          preload="auto"
          onPlay={() => {
            setIsPlaying(true);
            setHasError(false);
          }}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
          onError={() => {
            setIsPlaying(false);
            setHasError(true);
          }}
          className="w-full h-10 rounded-lg accent-amber-600"
        >
          Your browser does not support audio playback.
        </audio>
      )}

      {hasError && (
        <div className="flex items-center justify-between gap-2 text-xs text-red-600 dark:text-red-400">
          <span className="flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Could not stream audio inline in this browser.</span>
          </span>
          <a
            href={normalizedAudio}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold underline shrink-0"
          >
            Open Audio Directly
          </a>
        </div>
      )}
    </div>
  );
}

export default function AudioArticlePlayer({ readTime, audioUrl = '', audioCaption = '' }) {
  const normalizedAudio = normalizeMediaUrl(audioUrl);
  if (!normalizedAudio) {
    return null;
  }
  return (
    <AudioArticlePlayerInner
      key={normalizedAudio}
      readTime={readTime}
      normalizedAudio={normalizedAudio}
      audioCaption={audioCaption}
    />
  );
}
