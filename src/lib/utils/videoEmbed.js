/**
 * Utility to parse and format video URLs into responsive embeddable formats
 * Supports YouTube (Standard, Live, Shorts, youtu.be, embed), Vimeo, Google Drive,
 * direct video files, and external webpage video links.
 */

function normalizeMediaUrl(rawUrl) {
  let url = rawUrl.trim();
  if (!url) return '';
  if (
    !/^(https?:\/\/|data:|blob:|\/)/i.test(url) &&
    /^(www\.|youtube\.com|youtu\.be|vimeo\.com|drive\.google\.com)/i.test(url)
  ) {
    url = `https://${url}`;
  }
  return url;
}

export function parseVideoUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const url = normalizeMediaUrl(rawUrl);
  if (!url) return null;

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
      src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0&modestbranding=1`,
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
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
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
      isEmbed: true,
      isExternalLink: false
    };
  }

  // Generic iframe embed (e.g. if user already provided embed URL)
  if (url.includes('/embed/') || url.includes('player.')) {
    return {
      type: 'iframe',
      src: url,
      isEmbed: true,
      isExternalLink: false
    };
  }

  // External social/webpage video link (e.g. TikTok, X, Instagram, Facebook, news link)
  if (/^https?:\/\//i.test(url)) {
    return {
      type: 'external',
      src: url,
      isEmbed: false,
      isExternalLink: true
    };
  }

  return {
    type: 'video',
    src: url,
    isEmbed: false,
    isExternalLink: false
  };
}
