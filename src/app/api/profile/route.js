import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getUserByEmail, updateUserProfile } from '@/lib/auth/store';
import { getContent, saveContent } from '@/lib/contentStore';
import { syncAuthorProfileAcrossArticles } from '@/lib/articles/manager';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store'
};

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function replaceOldNamesInText(text, oldNames, newName) {
  if (!text || typeof text !== 'string' || !newName) return text;
  let result = text;
  // Sort longest first so "Lady Dakore Ekpendu" is replaced before "Lady Dakore"
  const sorted = [...oldNames]
    .filter((n) => n && n.trim() && n.trim().toLowerCase() !== newName.trim().toLowerCase())
    .sort((a, b) => b.length - a.length);
  for (const oldName of sorted) {
    const regex = new RegExp(escapeRegExp(oldName.trim()), 'gi');
    result = result.replace(regex, newName.trim());
  }
  return result;
}

async function propagateProfileToContentStores({ email, oldNames, newName, newBio, newAvatar }) {
  const cleanEmail = email.trim().toLowerCase();
  const isAdmin = cleanEmail === 'ekpendudakore@gmail.com';

  // 1. Sync editorial_team for ANY matching user (Admin or Journalist)
  try {
    const team = await getContent('editorial_team', []);
    if (Array.isArray(team) && team.length > 0) {
      let changed = false;
      const nextTeam = team.map((member) => {
        const memberEmail = (member?.email || '').trim().toLowerCase();
        const isMatch =
          (isAdmin && member?.id === 'team-01') ||
          (memberEmail && memberEmail === cleanEmail) ||
          (member?.name && oldNames.some((n) => n.toLowerCase() === member.name.trim().toLowerCase()));
        if (isMatch) {
          changed = true;
          return {
            ...member,
            name: newName || member.name,
            role: (newBio && newBio !== 'Reader Member') ? newBio : member.role,
            avatar: newAvatar || member.avatar
          };
        }
        return member;
      });
      if (changed) {
        await saveContent('editorial_team', nextTeam, { name: 'Editorial Board & Fellows Registry' });
      }
    }
  } catch (_) {}

  // 2. Sync broadcast media (podcast_shows, radio_channels, tv_channels), webinars, bureaus, training_enlisters
  const listStores = [
    { key: 'podcast_shows', metaName: 'Podcast Shows & Episodes', fields: ['host'] },
    { key: 'radio_channels', metaName: 'Radio Streams & Relays', fields: ['host'] },
    { key: 'tv_channels', metaName: 'Television Channels & Broadcasts', fields: ['host', 'anchor'] },
    { key: 'webinars', metaName: 'Webinars & Strategic Summits', fields: ['leadSpeaker', 'host'] },
    { key: 'bureau_contacts', metaName: 'Bureau Contacts Directory', fields: ['officerInCharge'] },
    { key: 'training_enlisters', metaName: 'Training Academy Enlisters', fields: ['approvalNotes'] }
  ];

  for (const store of listStores) {
    try {
      const items = await getContent(store.key, null);
      if (!Array.isArray(items) || items.length === 0) continue;
      let changed = false;
      const nextItems = items.map((item) => {
        if (!item || typeof item !== 'object') return item;
        const copy = { ...item };
        for (const field of store.fields) {
          if (typeof copy[field] === 'string' && copy[field]) {
            const updatedVal = replaceOldNamesInText(copy[field], oldNames, newName);
            if (updatedVal !== copy[field]) {
              copy[field] = updatedVal;
              changed = true;
            }
          }
        }
        return copy;
      });
      if (changed) {
        await saveContent(store.key, nextItems, { name: store.metaName });
      }
    } catch (_) {}
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const email = (searchParams.get('email') || '').trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: 'Email is required.' }, { status: 400, headers: NO_CACHE_HEADERS });
    }
    const user = await getUserByEmail(email);
    if (!user) {
      return NextResponse.json({ error: 'User profile not found.' }, { status: 404, headers: NO_CACHE_HEADERS });
    }
    const { passwordHash, rawPassword, ...safeUser } = user;
    return NextResponse.json({ success: true, user: safeUser }, { headers: NO_CACHE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: error?.message || 'Failed to load profile.' }, { status: 500, headers: NO_CACHE_HEADERS });
  }
}

export async function PATCH(request) {
  try {
    const body = await request.json();
    const { email, displayName, fullName, bio, avatar } = body;

    if (!email) {
      return NextResponse.json({ error: 'Email is required to update profile.' }, { status: 400, headers: NO_CACHE_HEADERS });
    }

    const cleanEmail = email.trim().toLowerCase();
    const previousUser = await getUserByEmail(cleanEmail);
    const oldNames = Array.from(
      new Set(
        [
          previousUser?.fullName,
          previousUser?.displayName,
          ...(Array.isArray(previousUser?.previousNames) ? previousUser.previousNames : []),
          ...(cleanEmail === 'ekpendudakore@gmail.com' ? ['Lady Dakore Ekpendu', 'Lady Dakore'] : [])
        ].filter(Boolean)
      )
    );

    const updated = await updateUserProfile(cleanEmail, {
      displayName,
      fullName,
      bio,
      avatar
    });

    const resolvedName = (updated.fullName || updated.displayName || '').trim();

    // Propagate updated name/role/avatar to ALL articles and content stores across the project
    await Promise.all([
      syncAuthorProfileAcrossArticles({
        email: cleanEmail,
        oldNames,
        newName: resolvedName,
        newRole: updated.bio,
        newAvatar: updated.avatar
      }),
      propagateProfileToContentStores({
        email: cleanEmail,
        oldNames,
        newName: resolvedName,
        newBio: updated.bio,
        newAvatar: updated.avatar
      })
    ]);

    // Revalidate all server-rendered routes so updated name/avatar sticks immediately everywhere
    try {
      revalidatePath('/', 'layout');
      revalidatePath('/');
      revalidatePath('/about');
      revalidatePath('/article/[slug]', 'page');
      revalidatePath('/coverage/[category]', 'page');
      revalidatePath('/special-reports');
      revalidatePath('/world-news');
      revalidatePath('/podcasts');
      revalidatePath('/radio');
      revalidatePath('/television');
      revalidatePath('/webinars');
      revalidatePath('/contacts');
      revalidatePath('/training');
      revalidatePath('/admin');
      revalidatePath('/dashboard');
    } catch (_) {}

    const { passwordHash, rawPassword, ...safeUser } = updated;
    return NextResponse.json({
      success: true,
      user: safeUser,
      message: 'Profile updated and synced across all sections.'
    }, { headers: NO_CACHE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: error?.message || 'Failed to update profile.' }, { status: 500, headers: NO_CACHE_HEADERS });
  }
}

export async function POST(request) {
  return PATCH(request);
}
