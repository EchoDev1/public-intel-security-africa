import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/client';

export const dynamic = 'force-dynamic';

const MEDIA_BUCKET = 'media';

async function uploadToSupabaseStorage(buffer, filename, mimeType) {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = createServerSupabaseClient();

    // Ensure public bucket exists (ignore error if it already exists)
    try {
      const { data: buckets } = await supabase.storage.listBuckets();
      const exists = Array.isArray(buckets) && buckets.some((b) => b.name === MEDIA_BUCKET);
      if (!exists) {
        await supabase.storage.createBucket(MEDIA_BUCKET, { public: true });
      }
    } catch (_) {}

    const storagePath = `uploads/${filename}`;
    const { error: uploadError } = await supabase.storage
      .from(MEDIA_BUCKET)
      .upload(storagePath, buffer, {
        contentType: mimeType || 'application/octet-stream',
        upsert: true
      });

    if (uploadError) {
      console.warn('Supabase storage upload warning:', uploadError.message);
      return null;
    }

    const { data: publicData } = supabase.storage
      .from(MEDIA_BUCKET)
      .getPublicUrl(storagePath);

    return publicData?.publicUrl || null;
  } catch (err) {
    console.warn('Supabase storage fallback note:', err?.message);
    return null;
  }
}

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || typeof file === 'string') {
      return NextResponse.json(
        { error: 'No valid file provided in upload request.' },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Sanitize filename
    const originalName = file.name || 'media-attachment';
    const ext = path.extname(originalName) || '.bin';
    const baseClean = path.basename(originalName, ext)
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-')
      .replace(/-+/g, '-');
    const filename = `${Date.now()}-${baseClean}${ext}`;
    const mimeType = file.type || 'application/octet-stream';

    // 1. Prefer permanent Supabase Storage URL (works on Vercel & all serverless hosts)
    const cloudUrl = await uploadToSupabaseStorage(buffer, filename, mimeType);
    if (cloudUrl) {
      return NextResponse.json({
        success: true,
        url: cloudUrl,
        filename,
        size: buffer.length,
        mimeType,
        storage: 'supabase',
        message: `File uploaded to cloud storage: ${filename}`
      });
    }

    // 2. Local filesystem fallback (dev environment)
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    const filePath = path.join(uploadsDir, filename);
    fs.writeFileSync(filePath, buffer);

    const publicUrl = `/uploads/${filename}`;

    return NextResponse.json({
      success: true,
      url: publicUrl,
      filename,
      size: buffer.length,
      mimeType,
      storage: 'local',
      message: `File uploaded successfully to ${publicUrl}`
    });
  } catch (error) {
    console.error('Error in /api/upload:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to upload media file.' },
      { status: 500 }
    );
  }
}
