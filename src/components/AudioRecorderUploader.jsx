'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Headphones, Mic, Square, Upload, X, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';

function pickSupportedAudioMime() {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return { mimeType: '', ext: 'webm' };
  }
  const candidates = [
    { mimeType: 'audio/webm;codecs=opus', ext: 'webm' },
    { mimeType: 'audio/webm', ext: 'webm' },
    { mimeType: 'audio/mp4', ext: 'm4a' },
    { mimeType: 'audio/ogg;codecs=opus', ext: 'ogg' },
    { mimeType: 'audio/ogg', ext: 'ogg' }
  ];
  for (const c of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
    } catch (_) {}
  }
  return { mimeType: '', ext: 'webm' };
}

function formatDuration(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

async function uploadAudioFileOrFallback(file) {
  try {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: formData });
    const data = await res.json();
    if (data?.success && data?.url) {
      return data.url;
    }
  } catch (_) {}

  return await new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => resolve(ev.target?.result || '');
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

/**
 * AudioRecorderUploader
 * Allows recording a live voice briefing directly in the browser,
 * uploading an audio file from device, or pasting an audio URL.
 */
export default function AudioRecorderUploader({
  audioUrl = '',
  onChangeAudioUrl,
  label = 'Audio Briefing / Voice Recording',
  onNotify
}) {
  const [isRecording, setIsRecording] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [localBlobUrl, setLocalBlobUrl] = useState('');

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  const notify = (msg) => {
    if (typeof onNotify === 'function') onNotify(msg);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (localBlobUrl) {
        try {
          URL.revokeObjectURL(localBlobUrl);
        } catch (_) {}
      }
    };
  }, [localBlobUrl]);

  const startRecording = async () => {
    setErrorMsg('');
    if (
      typeof window === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      const msg = 'Voice recording is not supported in this browser or requires a secure HTTPS / localhost connection.';
      setErrorMsg(msg);
      notify(msg);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      streamRef.current = stream;
      chunksRef.current = [];

      const { mimeType, ext } = pickSupportedAudioMime();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onerror = () => {
        setErrorMsg('Microphone recording encountered an error. Please try again.');
        setIsRecording(false);
        if (timerRef.current) clearInterval(timerRef.current);
        stream.getTracks().forEach((t) => t.stop());
      };

      recorder.onstop = async () => {
        if (timerRef.current) clearInterval(timerRef.current);
        stream.getTracks().forEach((t) => t.stop());
        setIsRecording(false);

        const actualType = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: actualType });
        if (blob.size === 0) {
          setErrorMsg('Recorded audio was empty. Please check your microphone and try again.');
          return;
        }

        const previewObjUrl = URL.createObjectURL(blob);
        setLocalBlobUrl((prev) => {
          if (prev) {
            try { URL.revokeObjectURL(prev); } catch (_) {}
          }
          return previewObjUrl;
        });

        setIsUploading(true);
        notify('Saving voice recording...');
        const fileExt = actualType.includes('mp4') ? 'm4a' : actualType.includes('ogg') ? 'ogg' : ext;
        const file = new File([blob], `voice-briefing-${Date.now()}.${fileExt}`, { type: actualType });
        const finalUrl = await uploadAudioFileOrFallback(file);
        setIsUploading(false);

        if (finalUrl) {
          if (onChangeAudioUrl) onChangeAudioUrl(finalUrl);
          notify('Voice recording saved and attached! Readers will hear this exact recording.');
        } else {
          setErrorMsg('Failed to save recorded audio. Please try again.');
        }
      };

      recorder.start(250);
      setRecordSeconds(0);
      setIsRecording(true);
      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      const msg =
        err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError'
          ? 'Microphone permission was denied. Please allow microphone access in your browser settings.'
          : err?.name === 'NotFoundError'
            ? 'No microphone was detected on this device.'
            : `Could not start voice recording: ${err?.message || 'Microphone error'}`;
      setErrorMsg(msg);
      notify(msg);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    setIsUploading(true);
    notify(`Uploading audio "${file.name}"...`);
    const url = await uploadAudioFileOrFallback(file);
    setIsUploading(false);
    if (url) {
      setLocalBlobUrl('');
      if (onChangeAudioUrl) onChangeAudioUrl(url);
      notify(`Audio "${file.name}" attached successfully!`);
    } else {
      setErrorMsg('Failed to upload audio file.');
    }
  };

  const handleClear = () => {
    setErrorMsg('');
    setLocalBlobUrl('');
    if (onChangeAudioUrl) onChangeAudioUrl('');
  };

  const previewSrc = audioUrl || localBlobUrl;

  return (
    <div className="space-y-2.5 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
      <div className="flex items-center justify-between gap-2">
        <label className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 text-xs">
          <Headphones className="w-3.5 h-3.5 text-emerald-600" />
          <span>{label}</span>
        </label>
        {audioUrl && (
          <button
            type="button"
            onClick={handleClear}
            className="text-[10px] text-red-500 hover:text-red-700 font-bold flex items-center gap-0.5"
          >
            <X className="w-3 h-3" />
            <span>Clear Audio</span>
          </button>
        )}
      </div>

      {/* Direct URL input */}
      <input
        type="text"
        placeholder="https://... (MP3/Audio URL, or record/upload below)"
        value={audioUrl}
        onChange={(e) => {
          setLocalBlobUrl('');
          if (onChangeAudioUrl) onChangeAudioUrl(e.target.value);
        }}
        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[11px]"
      />

      {/* Voice Record + File Upload Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {!isRecording ? (
          <button
            type="button"
            onClick={startRecording}
            disabled={isUploading}
            className="py-2 px-3 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Record Voice Briefing</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs flex items-center justify-center gap-2 border-2 border-red-500 animate-pulse"
          >
            <Square className="w-3.5 h-3.5 fill-red-500 text-red-500" />
            <span>Stop ({formatDuration(recordSeconds)})</span>
          </button>
        )}

        <label className={`cursor-pointer py-2 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-900 dark:text-emerald-200 text-center font-bold border border-emerald-300 dark:border-emerald-700 transition-colors text-xs flex items-center justify-center gap-1.5 ${
          isRecording || isUploading ? 'opacity-50 pointer-events-none' : ''
        }`}>
          <Upload className="w-3.5 h-3.5" />
          <span>Choose Audio File</span>
          <input
            type="file"
            accept="audio/*"
            disabled={isRecording || isUploading}
            className="hidden"
            onChange={handleFileUpload}
          />
        </label>
      </div>

      {isUploading && (
        <div className="flex items-center gap-2 text-[11px] font-mono text-amber-700 dark:text-amber-400">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          <span>Uploading audio briefing to server...</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-[11px] flex items-start gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Exact Recorded / Uploaded Audio Preview */}
      {previewSrc && !isRecording && (
        <div className="p-2.5 rounded-xl bg-slate-950 border border-emerald-500/70 space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-emerald-400 font-mono">
            <span className="flex items-center gap-1 font-bold">
              <CheckCircle2 className="w-3 h-3" />
              <span>Attached Audio Preview (Exact Reader Playback)</span>
            </span>
            <button
              type="button"
              onClick={handleClear}
              className="text-red-400 hover:text-red-300 font-bold"
            >
              Remove
            </button>
          </div>
          <audio key={previewSrc} src={previewSrc} controls preload="metadata" className="w-full h-9" />
        </div>
      )}
    </div>
  );
}
