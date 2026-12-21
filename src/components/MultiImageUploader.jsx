'use client';

import React, { useState } from 'react';
import { Image as ImageIcon, Plus, X, Star, Upload, Loader2, Crop } from 'lucide-react';
import ImageCropperModal from '@/components/ImageCropperModal';

function compressImageFallback(file, maxWidth = 1280, quality = 0.78) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(ev.target.result);
      img.src = ev.target.result;
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

async function uploadSingleImage(file) {
  try {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: formData });
    const data = await res.json();
    if (data?.success && data?.url) {
      return data.url;
    }
  } catch (_) {}
  return await compressImageFallback(file);
}

/**
 * MultiImageUploader
 * Supports up to `maxImages` (default 10) photos per news article via multi-file upload or URL.
 */
export default function MultiImageUploader({
  coverImage = '',
  galleryImages = [],
  onChangeCover,
  onChangeGallery,
  maxImages = 10,
  onNotify
}) {
  const [urlInput, setUrlInput] = useState('');
  const [uploadingCount, setUploadingCount] = useState(0);
  const [cropTarget, setCropTarget] = useState(null); // { src, index }

  // Build deduplicated ordered list where coverImage (if non-empty) is included
  const cleanGallery = Array.isArray(galleryImages)
    ? galleryImages.filter((u) => typeof u === 'string' && u.trim())
    : [];
  const allImages = Array.from(
    new Set([
      ...(coverImage && coverImage.trim() ? [coverImage.trim()] : []),
      ...cleanGallery.map((u) => u.trim())
    ])
  );

  const notify = (msg) => {
    if (typeof onNotify === 'function') onNotify(msg);
  };

  const syncImages = (nextList, preferredCover) => {
    const deduped = Array.from(
      new Set(nextList.filter((u) => typeof u === 'string' && u.trim()).map((u) => u.trim()))
    ).slice(0, maxImages);

    const nextCover =
      preferredCover && deduped.includes(preferredCover)
        ? preferredCover
        : deduped[0] || '';

    if (onChangeCover) onChangeCover(nextCover);
    if (onChangeGallery) onChangeGallery(deduped);
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (allImages.length >= maxImages) {
      notify(`Maximum of ${maxImages} photos reached. Remove one before adding another.`);
      return;
    }
    syncImages([...allImages, trimmed], coverImage || trimmed);
    setUrlInput('');
    notify('Photo URL added to article gallery.');
  };

  const handleFilesSelected = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = maxImages - allImages.length;
    if (remainingSlots <= 0) {
      notify(`Maximum of ${maxImages} photos reached.`);
      return;
    }

    const filesToProcess = files.slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      notify(`Only ${remainingSlots} slot(s) remaining (max ${maxImages} photos). Uploading first ${remainingSlots}.`);
    }

    setUploadingCount(filesToProcess.length);
    const uploadedUrls = [];
    for (const file of filesToProcess) {
      const url = await uploadSingleImage(file);
      if (url) uploadedUrls.push(url);
      setUploadingCount((c) => Math.max(0, c - 1));
    }

    if (uploadedUrls.length > 0) {
      const nextImages = [...allImages, ...uploadedUrls];
      const nextCover = coverImage || uploadedUrls[0];
      syncImages(nextImages, nextCover);
      notify(`${uploadedUrls.length} photo(s) uploaded and attached (${Math.min(maxImages, allImages.length + uploadedUrls.length)}/${maxImages}).`);
      // Prompt headline cropper automatically when the main cover photo is first added
      if (!coverImage && uploadedUrls[0]) {
        setCropTarget({ src: uploadedUrls[0], index: 0 });
      }
    } else {
      notify('Could not process selected image(s).');
    }
  };

  const handleCropComplete = async ({ blob, dataUrl }) => {
    if (!cropTarget) return;
    let finalUrl = dataUrl;
    if (blob) {
      try {
        const croppedFile = new File([blob], `headline-crop-${Date.now()}.jpg`, { type: 'image/jpeg' });
        const uploaded = await uploadSingleImage(croppedFile);
        if (uploaded) finalUrl = uploaded;
      } catch (_) {}
    }

    const updatedList = allImages.map((img, i) => (i === cropTarget.index || img === cropTarget.src ? finalUrl : img));
    const nextCover = (coverImage === cropTarget.src || cropTarget.index === 0) ? finalUrl : coverImage;
    syncImages(updatedList, nextCover);
    setCropTarget(null);
    notify('Headline photo cropped to 16:9 and saved.');
  };

  const handleRemove = (targetUrl) => {
    const next = allImages.filter((u) => u !== targetUrl);
    const nextCover = coverImage === targetUrl ? (next[0] || '') : coverImage;
    syncImages(next, nextCover);
  };

  const handleSetCover = (targetUrl) => {
    const reordered = [targetUrl, ...allImages.filter((u) => u !== targetUrl)];
    syncImages(reordered, targetUrl);
    notify('Primary cover photo updated.');
  };

  return (
    <div className="space-y-2.5 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
      <div className="flex items-center justify-between gap-2">
        <label className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 text-xs">
          <ImageIcon className="w-3.5 h-3.5 text-amber-600" />
          <span>News Photos (Up to {maxImages} Images)</span>
        </label>
        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
          allImages.length >= maxImages
            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
        }`}>
          {allImages.length} / {maxImages}
        </span>
      </div>

      {/* Paste URL + Add */}
      <div className="flex gap-1.5">
        <input
          type="text"
          placeholder="https://... (Paste image URL & click Add)"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddUrl();
            }
          }}
          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[11px]"
        />
        <button
          type="button"
          onClick={handleAddUrl}
          disabled={!urlInput.trim() || allImages.length >= maxImages}
          className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white font-bold text-xs flex items-center gap-1 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </div>

      {/* Multi-file upload button */}
      <label className={`cursor-pointer flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 text-amber-900 dark:text-amber-200 text-center font-bold border border-amber-300 dark:border-amber-700 transition-colors text-xs ${
        allImages.length >= maxImages ? 'opacity-50 pointer-events-none' : ''
      }`}>
        {uploadingCount > 0 ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Uploading {uploadingCount} photo(s)...</span>
          </>
        ) : (
          <>
            <Upload className="w-3.5 h-3.5" />
            <span>Choose Photos from Device (Select up to {maxImages - allImages.length} more)</span>
          </>
        )}
        <input
          type="file"
          accept="image/*"
          multiple
          disabled={allImages.length >= maxImages}
          className="hidden"
          onChange={handleFilesSelected}
        />
      </label>

      {/* Thumbnails Grid */}
      {allImages.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 gap-2 pt-1 max-h-60 overflow-y-auto pr-0.5">
          {allImages.map((imgUrl, idx) => {
            const isCover = idx === 0 || imgUrl === coverImage;
            return (
              <div
                key={`${imgUrl.slice(0, 40)}-${idx}`}
                className={`relative h-20 rounded-xl overflow-hidden border-2 group ${
                  isCover ? 'border-amber-500' : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <img src={imgUrl} alt={`News photo ${idx + 1}`} className="w-full h-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-1 flex items-center justify-between">
                  {isCover ? (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500 text-black font-black text-[9px] uppercase flex items-center gap-0.5">
                      <Star className="w-2.5 h-2.5 fill-black" />
                      Cover #{idx + 1}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSetCover(imgUrl)}
                      className="px-1.5 py-0.5 rounded bg-black/70 hover:bg-amber-500 hover:text-black text-white font-bold text-[9px] transition-colors"
                      title="Make this the main cover photo"
                    >
                      Set Cover
                    </button>
                  )}
                  <span className="text-[9px] font-mono text-white/90">#{idx + 1}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCropTarget({ src: imgUrl, index: idx })}
                  className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-black/75 text-white hover:bg-amber-600 transition-colors flex items-center gap-0.5 text-[9px] font-bold"
                  title="Crop photo to 16:9 headline size"
                >
                  <Crop className="w-2.5 h-2.5" />
                  <span>Crop</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(imgUrl)}
                  className="absolute top-1 right-1 p-1 rounded-full bg-black/75 text-white hover:bg-red-600 transition-colors"
                  title="Remove photo"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {cropTarget && (
        <ImageCropperModal
          imageSrc={cropTarget.src}
          onCancel={() => setCropTarget(null)}
          onCropComplete={handleCropComplete}
          title={cropTarget.index === 0 ? 'Crop Headline Cover Photo (16:9)' : `Crop News Photo #${cropTarget.index + 1} (16:9)`}
        />
      )}
    </div>
  );
}
