import { NextResponse } from 'next/server';
import { getUserByEmail, updateUserProfile } from '@/lib/auth/store';
import { getContent, saveContent } from '@/lib/contentStore';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const email = (searchParams.get('email') || '').trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: 'Email is required.' }, { status: 400 });
    }
    const user = await getUserByEmail(email);
    if (!user) {
      return NextResponse.json({ error: 'User profile not found.' }, { status: 404 });
    }
    const { passwordHash, rawPassword, ...safeUser } = user;
    return NextResponse.json({ success: true, user: safeUser });
  } catch (error) {
    return NextResponse.json({ error: error?.message || 'Failed to load profile.' }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const body = await request.json();
    const { email, displayName, fullName, bio, avatar } = body;

    if (!email) {
      return NextResponse.json({ error: 'Email is required to update profile.' }, { status: 400 });
    }

    const updated = await updateUserProfile(email, {
      displayName,
      fullName,
      bio,
      avatar
    });

    // If Super Admin (Lady Dakore) updated her profile, also sync her editorial_team card
    if (email.trim().toLowerCase() === 'ekpendudakore@gmail.com') {
      try {
        const team = await getContent('editorial_team', []);
        if (Array.isArray(team) && team.length > 0) {
          const nextTeam = team.map((member) => {
            if (
              member?.id === 'team-01' ||
              member?.email?.toLowerCase() === 'ekpendudakore@gmail.com'
            ) {
              return {
                ...member,
                name: updated.fullName || updated.displayName || member.name,
                role: updated.bio || member.role,
                avatar: updated.avatar || member.avatar
              };
            }
            return member;
          });
          await saveContent('editorial_team', nextTeam, { name: 'Editorial Board & Fellows Registry' });
        }
      } catch (_) {}
    }

    const { passwordHash, rawPassword, ...safeUser } = updated;
    return NextResponse.json({
      success: true,
      user: safeUser,
      message: 'Profile updated successfully.'
    });
  } catch (error) {
    return NextResponse.json({ error: error?.message || 'Failed to update profile.' }, { status: 500 });
  }
}

export async function POST(request) {
  return PATCH(request);
}
