'use client';

import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X, Images } from 'lucide-react';

/**
 * ArticleImageGallery
 * Interactive multi-image viewer + lightbox for readers on news article pages.
 */
export default function ArticleImageGallery({ images = [], title = '', caption = '' }) {
  const validImages = Array.from(
    new Set(
      (Array.isArray(images) ? images : []).filter(
        (u) => typeof u === 'string' && u.trim() !== ''
      )
    )
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') setActiveIndex((i) => (i + 1) % validImages.length);
      if (e.key === 'ArrowLeft') setActiveIndex((i) => (i - 1 + validImages.length) % validImages.length);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxOpen, validImages.length]);

  if (validImages.length === 0) return null;

  const safeIdx = activeIndex < validImages.length ? activeIndex : 0;
  const activeUrl = validImages[safeIdx];

  const goPrev = (e) => {
    e?.stopPropagation();
    setActiveIndex((i) => (i - 1 + validImages.length) % validImages.length);
  };

  const goNext = (e) => {
    e?.stopPropagation();
    setActiveIndex((i) => (i + 1) % validImages.length);
  };

  return (
    <div className="space-y-3">
      {/* Main Active Image Viewport */}
      <div
        onClick={() => setLightboxOpen(true)}
        className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md group cursor-zoom-in"
      >
        <img
          src={activeUrl}
          alt={`${title} - Photo ${safeIdx + 1}`}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
        />

        {/* Top-left photo count badge when multiple images exist */}
        {validImages.length > 1 && (
          <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-black/75 backdrop-blur-md text-white text-xs font-mono font-bold flex items-center gap-1.5 border border-white/15">
            <Images className="w-3.5 h-3.5 text-amber-400" />
            <span>Photo {safeIdx + 1} of {validImages.length}</span>
          </div>
        )}

        {/* Expand / Lightbox button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxOpen(true);
          }}
          className="absolute top-3 right-3 p-2 rounded-full bg-black/70 hover:bg-black/90 text-white border border-white/15 transition-colors"
          title="View Full Size"
        >
          <Maximize2 className="w-4 h-4" />
        </button>

        {/* Prev / Next Arrows */}
        {validImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/65 hover:bg-amber-600 text-white flex items-center justify-center shadow-lg transition-colors border border-white/20"
              aria-label="Previous photo"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/65 hover:bg-amber-600 text-white flex items-center justify-center shadow-lg transition-colors border border-white/20"
              aria-label="Next photo"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Thumbnail Strip when multiple images exist */}
      {validImages.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {validImages.map((imgUrl, idx) => (
            <button
              key={`${imgUrl.slice(0, 32)}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`relative w-20 h-14 sm:w-24 sm:h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                idx === safeIdx
                  ? 'border-amber-600 ring-2 ring-amber-500/40 scale-[1.02]'
                  : 'border-slate-200 dark:border-slate-700 opacity-75 hover:opacity-100'
              }`}
              title={`View photo ${idx + 1}`}
            >
              <img src={imgUrl} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
              <span className="absolute bottom-0.5 right-1 px-1 rounded bg-black/70 text-[9px] font-mono text-white">
                {idx + 1}
              </span>
            </button>
          ))}
        </div>
      )}

      {caption && (
        <p className="text-xs text-slate-500 dark:text-slate-400 italic px-2">
          {caption}
        </p>
      )}

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-4"
        >
          <div className="w-full max-w-5xl flex items-center justify-between text-white pb-3">
            <span className="text-xs font-mono text-amber-400 font-bold">
              {validImages.length > 1 ? `IMAGE ${safeIdx + 1} OF ${validImages.length}` : 'PHOTO DISPATCH'}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="p-2 rounded-full bg-white/10 hover:bg-red-600 text-white transition-colors"
              aria-label="Close lightbox"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl max-h-[80vh] flex items-center justify-center"
          >
            <img
              src={activeUrl}
              alt={`${title} - Full view ${safeIdx + 1}`}
              className="max-h-[78vh] w-auto max-w-full rounded-xl object-contain shadow-2xl"
            />
            {validImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/75 hover:bg-amber-600 text-white flex items-center justify-center border border-white/20"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/75 hover:bg-amber-600 text-white flex items-center justify-center border border-white/20"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
