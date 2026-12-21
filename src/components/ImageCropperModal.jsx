'use client';

import React, { useState, useRef } from 'react';
import { X, ZoomIn, ZoomOut, RotateCcw, Check, Crop, Move } from 'lucide-react';

/**
 * ImageCropperModal
 * Interactive 16:9 headline/cover image cropper with pan (mouse + touch) and zoom.
 * Outputs a clean 1280x720 JPEG blob/dataUrl so uploaded headline images never overlap or clip awkwardly.
 */
export default function ImageCropperModal({
  imageSrc,
  onCancel,
  onCropComplete,
  aspectRatio = 16 / 9,
  outputWidth = 1280,
  title = 'Crop Headline Cover Photo (16:9)'
}) {
  const containerRef = useRef(null);
  const imgRef = useRef(null);

  const [imgSize, setImgSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isProcessing, setIsProcessing] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const outputHeight = Math.round(outputWidth / aspectRatio);

  if (!imageSrc) return null;

  const handleImageLoad = (e) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    setImgSize({ width: naturalWidth, height: naturalHeight });
    setOffset({ x: 0, y: 0 });
    setZoom(1);
    setLoadError(false);
  };

  const clampOffset = (nextX, nextY, nextZoom = zoom) => {
    const box = containerRef.current;
    if (!box || !imgSize.width || !imgSize.height) return { x: nextX, y: nextY };

    const boxW = box.clientWidth;
    const boxH = box.clientHeight;
    const imgAspect = imgSize.width / imgSize.height;
    const boxAspect = boxW / boxH;

    // Base cover dimensions at zoom = 1
    let baseW, baseH;
    if (imgAspect > boxAspect) {
      baseH = boxH;
      baseW = boxH * imgAspect;
    } else {
      baseW = boxW;
      baseH = boxW / imgAspect;
    }

    const scaledW = baseW * nextZoom;
    const scaledH = baseH * nextZoom;

    const maxOffsetX = Math.max(0, (scaledW - boxW) / 2);
    const maxOffsetY = Math.max(0, (scaledH - boxH) / 2);

    return {
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, nextX)),
      y: Math.max(-maxOffsetY, Math.min(maxOffsetY, nextY))
    };
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    setDragging(true);
    setDragStart({ x: clientX - offset.x, y: clientY - offset.y });
  };

  const handlePointerMove = (e) => {
    if (!dragging) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const clamped = clampOffset(clientX - dragStart.x, clientY - dragStart.y);
    setOffset(clamped);
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const handleZoomChange = (nextZoom) => {
    const clampedZoom = Math.max(1, Math.min(3, nextZoom));
    setZoom(clampedZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, clampedZoom));
  };

  const handleApplyCrop = async () => {
    const box = containerRef.current;
    const img = imgRef.current;
    if (!box || !img || !imgSize.width || !imgSize.height) return;

    setIsProcessing(true);
    try {
      const boxW = box.clientWidth;
      const boxH = box.clientHeight;
      const imgAspect = imgSize.width / imgSize.height;
      const boxAspect = boxW / boxH;

      let baseW, baseH;
      if (imgAspect > boxAspect) {
        baseH = boxH;
        baseW = boxH * imgAspect;
      } else {
        baseW = boxW;
        baseH = boxW / imgAspect;
      }

      const scaledW = baseW * zoom;
      const scaledH = baseH * zoom;

      // Top-left of the image relative to the crop box
      const imgLeft = (boxW - scaledW) / 2 + offset.x;
      const imgTop = (boxH - scaledH) / 2 + offset.y;

      // Convert crop box (0, 0, boxW, boxH) into source image coordinates
      const scaleToNaturalX = imgSize.width / scaledW;
      const scaleToNaturalY = imgSize.height / scaledH;

      const sx = Math.max(0, -imgLeft * scaleToNaturalX);
      const sy = Math.max(0, -imgTop * scaleToNaturalY);
      const sWidth = Math.min(imgSize.width - sx, boxW * scaleToNaturalX);
      const sHeight = Math.min(imgSize.height - sy, boxH * scaleToNaturalY);

      const canvas = document.createElement('canvas');
      canvas.width = outputWidth;
      canvas.height = outputHeight;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, outputWidth, outputHeight);
      ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, outputWidth, outputHeight);

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      await onCropComplete({ blob, dataUrl });
    } catch (err) {
      console.error('Crop failed:', err);
      setLoadError(true);
    } finally {
      setIsProcessing(false);
    }
  };

  // Compute rendered image style inside crop box
  const getImageStyle = () => {
    if (!imgSize.width || !imgSize.height) return {};
    const imgAspect = imgSize.width / imgSize.height;
    const isWider = imgAspect > aspectRatio;
    return {
      width: isWider ? 'auto' : '100%',
      height: isWider ? '100%' : 'auto',
      maxWidth: 'none',
      maxHeight: 'none',
      transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px)) scale(${zoom})`,
      transformOrigin: 'center center'
    };
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Crop className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Crop Viewport */}
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5 font-medium">
              <Move className="w-3.5 h-3.5 text-amber-600" />
              Drag photo to position headline frame, then use zoom slider
            </span>
            <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
              {outputWidth} × {outputHeight} (16:9)
            </span>
          </div>

          <div
            ref={containerRef}
            onMouseDown={handlePointerDown}
            onMouseMove={handlePointerMove}
            onMouseUp={handlePointerUp}
            onMouseLeave={handlePointerUp}
            onTouchStart={handlePointerDown}
            onTouchMove={handlePointerMove}
            onTouchEnd={handlePointerUp}
            className="relative w-full aspect-[16/9] rounded-xl overflow-hidden bg-slate-950 border-2 border-amber-500/70 cursor-grab active:cursor-grabbing select-none"
          >
            <img
              ref={imgRef}
              src={imageSrc}
              alt="Crop preview"
              crossOrigin="anonymous"
              onLoad={handleImageLoad}
              onError={() => setLoadError(true)}
              draggable={false}
              style={getImageStyle()}
              className="absolute top-1/2 left-1/2 pointer-events-none select-none"
            />

            {/* Rule-of-thirds overlay grid */}
            <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3">
              <div className="border-r border-b border-white/20"></div>
              <div className="border-r border-b border-white/20"></div>
              <div className="border-b border-white/20"></div>
              <div className="border-r border-b border-white/20"></div>
              <div className="border-r border-b border-white/20"></div>
              <div className="border-b border-white/20"></div>
              <div className="border-r border-white/20"></div>
              <div className="border-r border-white/20"></div>
              <div></div>
            </div>
          </div>

          {loadError && (
            <p className="text-xs text-red-600 dark:text-red-400 font-medium">
              Note: External image host may block cross-origin canvas cropping. Uploading from your device always supports cropping.
            </p>
          )}

          {/* Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 flex-1">
              <button
                type="button"
                onClick={() => handleZoomChange(zoom - 0.15)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <input
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
                className="flex-1 accent-amber-600"
              />
              <button
                type="button"
                onClick={() => handleZoomChange(zoom + 0.15)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <span className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 w-10 text-right">
                {zoom.toFixed(1)}x
              </span>
              <button
                type="button"
                onClick={() => { setZoom(1); setOffset({ x: 0, y: 0 }); }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 text-xs font-semibold flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            <div className="flex items-center gap-2 justify-end">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isProcessing || loadError}
                onClick={handleApplyCrop}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isProcessing ? 'Cropping...' : 'Apply Crop & Save'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
