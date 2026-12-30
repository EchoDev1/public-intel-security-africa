import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getContent, saveContent } from '@/lib/contentStore';
import { INITIAL_SOCIAL_LINKS } from '@/lib/data/socials';
import { CATEGORIES, SPECIALIZED_HUBS } from '@/lib/data/categories';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store'
};

const DEFAULT_HEADER = {
  siteName: 'Public Intel Security Africa',
  emergencyPhone: '09090001515',
  emergencyEmail: 'Info@publicintelsecurity.africa',
  tagline: 'Strategic Intelligence & Defense Telemetry Network for Africa',
  showBreakingTicker: true,
  breakingTickerText: 'MARITIME ALERT: Gulf of Guinea Multinational Naval Patrol Upgraded across Sector B   SADC Regional Force Mandate Extended'
};

const DEFAULT_FOOTER = {
  aboutText: 'Public Intel Security Africa is a leading multi-platform security media production of Plugins Media Limited, dedicated to reshaping public discourse on security through informed journalism, expert analysis, strategic dialogue, and solution-driven events.',
  headOffice: 'Plot 428 Constitution Ave, Central Business District, Abuja, FCT, Nigeria',
  nairobiOffice: 'Riverside Square, 5th Floor Defense Media Wing, Nairobi, Kenya',
  copyright: `Public Intel Security Africa. A Multi-Platform Media Production of Plugins Media Limited. All rights reserved.`,
  hotlineEmail: 'Info@publicintelsecurity.africa',
  hotlinePhone: 'Signal / PGP: 09090001515'
};

function ensureTikTokLink(links) {
  if (!Array.isArray(links)) return INITIAL_SOCIAL_LINKS;
  const hasTikTok = links.some((s) => (s.platform || '').toLowerCase().includes('tiktok'));
  if (hasTikTok) return links;
  const tiktokDefault = INITIAL_SOCIAL_LINKS.find((s) => (s.platform || '').toLowerCase().includes('tiktok'));
  return tiktokDefault ? [...links, tiktokDefault] : links;
}

function normalizeFooterSettings(settings) {
  if (!settings || typeof settings !== 'object') return DEFAULT_FOOTER;
  const next = { ...DEFAULT_FOOTER, ...settings };
  if (!next.hotlineEmail || next.hotlineEmail === 'tips@publicintel.africa' || next.hotlineEmail === 'tips@publicintelsecurity.africa') {
    next.hotlineEmail = DEFAULT_FOOTER.hotlineEmail;
  }
  if (!next.hotlinePhone || next.hotlinePhone === 'Signal / PGP: +234 800-PUBLIC-INTEL') {
    next.hotlinePhone = DEFAULT_FOOTER.hotlinePhone;
  }
  return next;
}

const DEFAULT_DIVISIONS = SPECIALIZED_HUBS.map((h, idx) => ({
  id: `div-${idx + 1}`,
  name: h.name,
  slug: h.slug,
  path: h.path,
  desc: h.desc,
  category: 'Specialized Division',
  status: 'Active',
  featuredImage: 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=800&q=80',
  videoUrl: ''
}));

const DUMMY_PROFILE_IDS = new Set(['team-02', 'team-03', 'team-04']);

const DEFAULT_EDITORIAL_TEAM = [
  {
    id: 'team-01',
    name: 'Dakore Ekpendu',
    role: 'Executive Director & Editor-in-Chief',
    bureau: 'Abuja Headquarters (West Africa)',
    clearance: 'Super Admin / Top Secret',
    beats: 'Defense Policy, Intelligence Synthesis, High-Level Strategic Summits',
    status: 'Active Command',
    avatar: '',
    email: 'Ekpendudakore@gmail.com'
  }
];

function stripDummyEditorialProfiles(team) {
  if (!Array.isArray(team)) return DEFAULT_EDITORIAL_TEAM;
  return team.filter((member) => !DUMMY_PROFILE_IDS.has(member?.id));
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const section = searchParams.get('section');

    if (section === 'header') {
      const headerSettings = await getContent('header_settings', DEFAULT_HEADER);
      return NextResponse.json({ success: true, headerSettings }, { headers: NO_CACHE_HEADERS });
    }

    if (section === 'footer') {
      const footerSettings = normalizeFooterSettings(await getContent('footer_settings', DEFAULT_FOOTER));
      return NextResponse.json({ success: true, footerSettings }, { headers: NO_CACHE_HEADERS });
    }

    if (section === 'socials') {
      const socialLinks = ensureTikTokLink(await getContent('social_links', INITIAL_SOCIAL_LINKS));
      return NextResponse.json({ success: true, socialLinks }, { headers: NO_CACHE_HEADERS });
    }

    if (section === 'divisions') {
      const specializedDivisions = await getContent('specialized_divisions', DEFAULT_DIVISIONS);
      return NextResponse.json({ success: true, specializedDivisions }, { headers: NO_CACHE_HEADERS });
    }

    if (section === 'editorial_team') {
      const editorialTeam = stripDummyEditorialProfiles(await getContent('editorial_team', DEFAULT_EDITORIAL_TEAM));
      return NextResponse.json({ success: true, editorialTeam }, { headers: NO_CACHE_HEADERS });
    }

    if (section === 'categories') {
      const categories = await getContent('custom_categories', CATEGORIES);
      return NextResponse.json({ success: true, categories: Array.isArray(categories) ? categories : CATEGORIES }, { headers: NO_CACHE_HEADERS });
    }

    // Default: return all configuration
    const [headerSettings, rawFooterSettings, rawSocialLinks, specializedDivisions, rawEditorialTeam, rawCategories] = await Promise.all([
      getContent('header_settings', DEFAULT_HEADER),
      getContent('footer_settings', DEFAULT_FOOTER),
      getContent('social_links', INITIAL_SOCIAL_LINKS),
      getContent('specialized_divisions', DEFAULT_DIVISIONS),
      getContent('editorial_team', DEFAULT_EDITORIAL_TEAM),
      getContent('custom_categories', CATEGORIES)
    ]);

    const footerSettings = normalizeFooterSettings(rawFooterSettings);
    const socialLinks = ensureTikTokLink(rawSocialLinks);
    const editorialTeam = stripDummyEditorialProfiles(rawEditorialTeam);
    const categories = Array.isArray(rawCategories) && rawCategories.length > 0 ? rawCategories : CATEGORIES;

    return NextResponse.json({
      success: true,
      headerSettings,
      footerSettings,
      socialLinks,
      specializedDivisions,
      editorialTeam,
      categories
    }, { headers: NO_CACHE_HEADERS });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, {
      status: 500,
      headers: NO_CACHE_HEADERS
    });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { action, data } = body;

    if (action === 'save_header') {
      await saveContent('header_settings', data, { name: 'Header Section & Breaking Ticker Controls' });
      // If breaking ticker text is set, also update breakingAlerts in threat matrix data
      if (data?.breakingTickerText) {
        try {
          const currentThreat = await getContent('threat_matrix');
          if (currentThreat && currentThreat.breakingAlerts) {
            const updatedAlerts = [data.breakingTickerText, ...(currentThreat.breakingAlerts.filter(a => a !== data.breakingTickerText))];
            await saveContent('threat_matrix', { ...currentThreat, breakingAlerts: updatedAlerts }, { name: 'Continental Security Threat Matrix' });
          }
        } catch (_) {}
      }
      try {
        revalidatePath('/', 'layout');
        revalidatePath('/');
      } catch (_) {}
      return NextResponse.json({ success: true, message: 'Header settings saved successfully.' }, { headers: NO_CACHE_HEADERS });
    }

    if (action === 'save_footer') {
      await saveContent('footer_settings', data, { name: 'Footer Section & Bureau Directory' });
      try {
        revalidatePath('/', 'layout');
        revalidatePath('/');
        revalidatePath('/about');
        revalidatePath('/contacts');
      } catch (_) {}
      return NextResponse.json({ success: true, message: 'Footer settings saved successfully.' }, { headers: NO_CACHE_HEADERS });
    }

    if (action === 'save_socials') {
      await saveContent('social_links', data, { name: 'Official Social Media Accounts & Channels' });
      try {
        revalidatePath('/', 'layout');
        revalidatePath('/');
      } catch (_) {}
      return NextResponse.json({ success: true, message: 'Social media links saved successfully.' }, { headers: NO_CACHE_HEADERS });
    }

    if (action === 'save_divisions') {
      await saveContent('specialized_divisions', data, { name: 'Specialized Divisions Directory' });
      try {
        revalidatePath('/', 'layout');
        revalidatePath('/');
        revalidatePath('/coverage');
      } catch (_) {}
      return NextResponse.json({ success: true, message: 'Specialized divisions directory saved successfully.' }, { headers: NO_CACHE_HEADERS });
    }

    if (action === 'save_editorial_team') {
      await saveContent('editorial_team', data, { name: 'Editorial Board & Fellows Registry' });
      try {
        revalidatePath('/about');
        revalidatePath('/');
      } catch (_) {}
      return NextResponse.json({ success: true, message: 'Editorial board and fellows saved successfully.' }, { headers: NO_CACHE_HEADERS });
    }

    if (action === 'save_categories') {
      await saveContent('custom_categories', Array.isArray(data) ? data : CATEGORIES, { name: 'News Verticals & Categories' });
      try {
        revalidatePath('/', 'layout');
        revalidatePath('/');
        revalidatePath('/coverage');
        revalidatePath('/coverage/[category]', 'page');
      } catch (_) {}
      return NextResponse.json({ success: true, message: 'Categories saved successfully.' }, { headers: NO_CACHE_HEADERS });
    }

    if (action === 'purge_dummy_profiles') {
      const currentTeam = await getContent('editorial_team', DEFAULT_EDITORIAL_TEAM);
      const cleanedTeam = stripDummyEditorialProfiles(currentTeam);
      await saveContent('editorial_team', cleanedTeam, { name: 'Editorial Board & Fellows Registry' });
      try {
        revalidatePath('/about');
        revalidatePath('/');
      } catch (_) {}
      return NextResponse.json({
        success: true,
        editorialTeam: cleanedTeam,
        message: 'All dummy editorial profiles removed permanently.'
      }, { headers: NO_CACHE_HEADERS });
    }

    return NextResponse.json({ success: false, error: 'Unknown action specified' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, {
      status: 500,
      headers: NO_CACHE_HEADERS
    });
  }
}
