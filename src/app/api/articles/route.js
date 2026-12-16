import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { 
  getLiveArticlesCollection, 
  saveRealArticle, 
  deleteArticle, 
  purgeAllDummyArticles, 
  getArticlesMetaAsync,
  getRealArticles 
} from '@/lib/articles/manager';
import { getUserByEmail } from '@/lib/auth/store';

function normalizeTitle(title) {
  return String(title || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function isAdminEmail(email) {
  return String(email || '').trim().toLowerCase() === 'ekpendudakore@gmail.com';
}

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function revalidateAllArticlePaths() {
  try {
    revalidatePath('/', 'layout');
    revalidatePath('/');
    revalidatePath('/special-reports');
    revalidatePath('/world-news');
    revalidatePath('/coverage/[category]', 'page');
    revalidatePath('/article/[slug]', 'page');
    revalidatePath('/dashboard');
  } catch (_) {}
}

export async function GET() {
  try {
    const articles = await getLiveArticlesCollection();
    const realArticles = await getRealArticles();
    const meta = await getArticlesMetaAsync();

    return NextResponse.json({
      success: true,
      articles,
      realCount: realArticles.length,
      dummyCount: meta?.isDummyPurged ? 0 : Math.max(0, articles.length - realArticles.length),
      isDummyPurged: Boolean(meta?.isDummyPurged),
      deletedDummyIds: meta?.deletedDummyIds || []
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate'
      }
    });
  } catch (error) {
    console.error('Error fetching articles:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to fetch articles' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();

    if (!body.title || !body.categorySlug) {
      return NextResponse.json(
        { error: 'Title and category are required to publish an article.' },
        { status: 400 }
      );
    }

    const resolvedCover = String(
      body.coverImage || body.image || (Array.isArray(body.galleryImages) ? body.galleryImages[0] : '') || ''
    ).trim();
    if (!resolvedCover) {
      return NextResponse.json(
        { error: 'A cover image is required. Please add an image before publishing.' },
        { status: 400 }
      );
    }

    const actorEmail = (body.actorEmail || body.authorEmail || body.author?.email || '').trim().toLowerCase();
    const isEdit = Boolean(body.isEdit);

    // Role & boundary verification when actorEmail is supplied
    let isActorAdmin = isAdminEmail(actorEmail);
    if (actorEmail && !isActorAdmin) {
      const actor = await getUserByEmail(actorEmail);
      if (!actor || (actor.role !== 'journalist' && actor.role !== 'admin')) {
        return NextResponse.json(
          { error: 'Only Administrator or verified Journalists can publish or edit news.' },
          { status: 403 }
        );
      }
      isActorAdmin = actor.role === 'admin';
    }

    const allArticles = await getLiveArticlesCollection();

    if (isEdit) {
      const target = allArticles.find(
        (a) => (body.id && a.id === body.id) || (body.slug && a.slug === body.slug)
      );
      if (target && !isActorAdmin && actorEmail) {
        const ownerEmail = (target.authorEmail || target.author?.email || '').trim().toLowerCase();
        if (ownerEmail !== actorEmail) {
          return NextResponse.json(
            { error: 'Access denied: Journalists can only edit their own news articles.' },
            { status: 403 }
          );
        }
      }
    } else {
      // Duplicate news prevention across the entire platform
      const incomingTitle = normalizeTitle(body.title);
      const incomingSlug = String(body.slug || '')
        .trim()
        .toLowerCase();
      const duplicate = allArticles.find((a) => {
        if (body.id && a.id === body.id) return false;
        const existingTitle = normalizeTitle(a.title);
        const existingSlug = String(a.slug || '').trim().toLowerCase();
        return (incomingTitle && existingTitle === incomingTitle) || (incomingSlug && existingSlug === incomingSlug);
      });

      if (duplicate) {
        return NextResponse.json(
          {
            error: `This news article ("${duplicate.title}") already exists on the platform. Duplicate news cannot be re-added.`,
            duplicate: true,
            existingArticle: { id: duplicate.id, slug: duplicate.slug, title: duplicate.title }
          },
          { status: 409 }
        );
      }
    }

    const { isEdit: _dropEditFlag, actorEmail: _dropActorEmail, ...articlePayload } = body;
    const saved = await saveRealArticle(articlePayload);
    revalidateAllArticlePaths();

    const articles = await getLiveArticlesCollection();
    const realArticles = await getRealArticles();
    const meta = await getArticlesMetaAsync();

    return NextResponse.json({
      success: true,
      article: saved,
      articles,
      realCount: realArticles.length,
      isDummyPurged: Boolean(meta?.isDummyPurged),
      deletedDummyIds: meta?.deletedDummyIds || [],
      message: `Article "${saved.title}" published live.`
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate'
      }
    });
  } catch (error) {
    console.error('Error saving article:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to save article' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    const id = searchParams.get('id');
    const slug = searchParams.get('slug');
    const actorEmail = (searchParams.get('actorEmail') || '').trim().toLowerCase();

    if (action === 'purge_dummy') {
      if (actorEmail && !isAdminEmail(actorEmail)) {
        return NextResponse.json({ error: 'Only Administrator can purge dummy news.' }, { status: 403 });
      }
      const res = await purgeAllDummyArticles();
      revalidateAllArticlePaths();
      const articles = await getLiveArticlesCollection();
      const realArticles = await getRealArticles();
      const meta = await getArticlesMetaAsync();
      return NextResponse.json({
        ...res,
        articles,
        realCount: realArticles.length,
        isDummyPurged: true,
        deletedDummyIds: meta?.deletedDummyIds || []
      }, {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate'
        }
      });
    }

    if (id || slug) {
      if (actorEmail && !isAdminEmail(actorEmail)) {
        const actor = await getUserByEmail(actorEmail);
        if (!actor || (actor.role !== 'journalist' && actor.role !== 'admin')) {
          return NextResponse.json({ error: 'Unauthorized to delete articles.' }, { status: 403 });
        }
        if (actor.role !== 'admin') {
          const allArticles = await getLiveArticlesCollection();
          const target = allArticles.find(
            (a) => (id && (a.id === id || a.slug === id)) || (slug && (a.slug === slug || a.id === slug))
          );
          const ownerEmail = (target?.authorEmail || target?.author?.email || '').trim().toLowerCase();
          if (!target || ownerEmail !== actorEmail) {
            return NextResponse.json(
              { error: 'Access denied: Journalists can only delete their own news articles.' },
              { status: 403 }
            );
          }
        }
      }

      await deleteArticle(id, slug);
      revalidateAllArticlePaths();
      const articles = await getLiveArticlesCollection();
      const realArticles = await getRealArticles();
      const meta = await getArticlesMetaAsync();
      return NextResponse.json({
        success: true,
        articles,
        realCount: realArticles.length,
        isDummyPurged: Boolean(meta?.isDummyPurged),
        deletedDummyIds: meta?.deletedDummyIds || [],
        message: `Article ${id || slug} deleted successfully.`
      }, {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate'
        }
      });
    }

    return NextResponse.json(
      { error: 'Specify an article id or action=purge_dummy' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error deleting article:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to delete article' },
      { status: 500 }
    );
  }
}
