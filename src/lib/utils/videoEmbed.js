/**
 * Utility to parse and format video & podcast URLs into responsive embeddable formats.
 * Supports YouTube (Standard, Live, Shorts, youtu.be, embed), Vimeo, Google Drive,
 * Spotify, SoundCloud, direct media files, and external webpage links.
 */

export function normalizeMediaUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let url = rawUrl.trim();
  if (!url) return '';
  if (
    !/^(https?:\/\/|data:|blob:|\/)/i.test(url) &&
    /^(www\.|youtube\.com|youtu\.be|vimeo\.com|drive\.google\.com|open\.spotify\.com|soundcloud\.com)/i.test(url)
  ) {
    url = `https://${url}`;
  }
  return url;
}

export function isDirectAudioUrl(rawUrl) {
  const url = normalizeMediaUrl(rawUrl);
  if (!url) return false;
  return (
    /\.(mp3|wav|ogg|m4a|aac|flac|webm)(\?.*)?$/i.test(url) ||
    url.startsWith('data:audio/') ||
    url.startsWith('blob:') ||
    url.startsWith('/uploads/') ||
    url.includes('/storage/v1/object/public/')
  );
}

export function parseVideoUrl(rawUrl, options = {}) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const url = normalizeMediaUrl(rawUrl);
  if (!url) return null;

  const autoplayParam = options.autoplay ? '&autoplay=1' : '';

  // Direct video file, local upload, or data/blob URL
  const isDirectFile =
    /\.(mp4|webm|ogg|mov|m4v|m3u8)(\?.*)?$/i.test(url) ||
    url.startsWith('data:video/') ||
    url.startsWith('blob:') ||
    url.startsWith('/uploads/') ||
    url.includes('/storage/v1/object/public/');
  if (isDirectFile) {
    return {
      type: 'video',
      src: url,
      originalUrl: url,
      isEmbed: false,
      isExternalLink: false
    };
  }

  // YouTube match: handles watch?v=, youtu.be/, shorts/, live/, embed/
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|live|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i
  );
  if (ytMatch && ytMatch[1]) {
    return {
      type: 'youtube',
      id: ytMatch[1],
      src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0&modestbranding=1${autoplayParam}`,
      originalUrl: url,
      isEmbed: true,
      isExternalLink: false
    };
  }

  // Vimeo match
  const vimeoMatch = url.match(/(?:vimeo\.com\/)(?:.*\/)?([0-9]+)/i);
  if (vimeoMatch && vimeoMatch[1]) {
    return {
      type: 'vimeo',
      id: vimeoMatch[1],
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}${options.autoplay ? '?autoplay=1' : ''}`,
      originalUrl: url,
      isEmbed: true,
      isExternalLink: false
    };
  }

  // Google Drive file preview
  const driveMatch = url.match(/drive\.google\.com\/file\/d\/([^/]+)/i);
  if (driveMatch && driveMatch[1]) {
    return {
      type: 'iframe',
      src: `https://drive.google.com/file/d/${driveMatch[1]}/preview`,
      originalUrl: url,
      isEmbed: true,
      isExternalLink: false
    };
  }

  // Generic iframe embed (e.g. if user already provided embed URL)
  if (url.includes('/embed/') || url.includes('player.')) {
    return {
      type: 'iframe',
      src: url,
      originalUrl: url,
      isEmbed: true,
      isExternalLink: false
    };
  }

  // External social/webpage video link (e.g. TikTok, X, Instagram, Facebook, YouTube channel, news link)
  if (/^https?:\/\//i.test(url)) {
    return {
      type: 'external',
      src: url,
      originalUrl: url,
      isEmbed: false,
      isExternalLink: true
    };
  }

  return {
    type: 'video',
    src: url,
    originalUrl: url,
    isEmbed: false,
    isExternalLink: false
  };
}

export function parsePodcastUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const url = normalizeMediaUrl(rawUrl);
  if (!url) return null;

  if (isDirectAudioUrl(url)) {
    return {
      type: 'audio',
      src: url,
      originalUrl: url,
      isDirectAudio: true,
      isEmbed: false,
      isExternalLink: false
    };
  }

  // Spotify episode / show / track embed
  const spotifyMatch = url.match(/open\.spotify\.com\/(episode|show|track|playlist)\/([a-zA-Z0-9]+)/i);
  if (spotifyMatch) {
    return {
      type: 'spotify',
      src: `https://open.spotify.com/embed/${spotifyMatch[1]}/${spotifyMatch[2]}?utm_source=generator`,
      originalUrl: url,
      isDirectAudio: false,
      isEmbed: true,
      isExternalLink: false
    };
  }

  // YouTube / Vimeo / Google Drive video podcast
  const videoParsed = parseVideoUrl(url);
  if (videoParsed && videoParsed.isEmbed) {
    return {
      ...videoParsed,
      isDirectAudio: false
    };
  }

  // External podcast platform link (Apple Podcasts, SoundCloud, etc.)
  if (/^https?:\/\//i.test(url)) {
    return {
      type: 'external',
      src: url,
      originalUrl: url,
      isDirectAudio: false,
      isEmbed: false,
      isExternalLink: true
    };
  }

  return null;
}
