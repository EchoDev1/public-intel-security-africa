import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import {
  listAllUsers,
  createOrUpdateJournalist,
  updateUserProfile,
  deleteUserAccount
} from '@/lib/auth/store';
import { syncAuthorProfileAcrossArticles } from '@/lib/articles/manager';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store'
};

function isAdminActor(email) {
  return (email || '').trim().toLowerCase() === 'ekpendudakore@gmail.com';
}

export async function GET() {
  try {
    const users = await listAllUsers();
    return NextResponse.json({ success: true, users }, { headers: NO_CACHE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: error?.message || 'Failed to list users.' }, { status: 500, headers: NO_CACHE_HEADERS });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { actorEmail, email, fullName, password, role } = body;

    if (!isAdminActor(actorEmail)) {
      return NextResponse.json(
        { error: 'Only Administrator can add or upgrade journalists.' },
        { status: 403 }
      );
    }

    if (!email) {
      return NextResponse.json({ error: 'Email is required.' }, { status: 400 });
    }

    const user = await createOrUpdateJournalist({
      email,
      fullName,
      password,
      role: role || 'journalist'
    });

    if (fullName) {
      await syncAuthorProfileAcrossArticles({
        email,
        newName: user.fullName || user.displayName,
        newRole: user.bio,
        newAvatar: user.avatar
      });
      try {
        revalidatePath('/', 'layout');
        revalidatePath('/');
        revalidatePath('/article/[slug]', 'page');
      } catch (_) {}
    }

    const users = await listAllUsers();
    return NextResponse.json({
      success: true,
      user,
      users,
      message: `${user.fullName || user.email} is now a verified ${user.role}.`
    });
  } catch (error) {
    return NextResponse.json({ error: error?.message || 'Failed to save user.' }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const body = await request.json();
    const { actorEmail, email, role } = body;

    if (!isAdminActor(actorEmail)) {
      return NextResponse.json(
        { error: 'Only Administrator can change user roles.' },
        { status: 403 }
      );
    }

    if (!email || !role) {
      return NextResponse.json({ error: 'Email and target role are required.' }, { status: 400 });
    }

    const updated = await updateUserProfile(email, {
      role,
      bio: role === 'journalist' ? 'Verified Field Journalist' : 'Reader Member'
    });

    const users = await listAllUsers();
    const { passwordHash, rawPassword, ...safeUser } = updated;
    return NextResponse.json({
      success: true,
      user: safeUser,
      users,
      message: `Updated ${safeUser.email} role to ${safeUser.role}.`
    });
  } catch (error) {
    return NextResponse.json({ error: error?.message || 'Failed to update user role.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const actorEmail = searchParams.get('actorEmail');
    const email = searchParams.get('email');

    if (!isAdminActor(actorEmail)) {
      return NextResponse.json(
        { error: 'Only Administrator can delete user profiles.' },
        { status: 403 }
      );
    }

    if (!email) {
      return NextResponse.json({ error: 'Target email is required.' }, { status: 400 });
    }

    await deleteUserAccount(email);
    const users = await listAllUsers();
    return NextResponse.json({
      success: true,
      users,
      message: `Profile ${email} deleted permanently.`
    }, { headers: NO_CACHE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: error?.message || 'Failed to delete profile.' }, { status: 500 });
  }
}
