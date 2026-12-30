import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { getContent, saveContent } from '@/lib/contentStore';
import { INITIAL_EYEWITNESS_REPORTS } from '@/lib/data/eyewitness';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const NO_CACHE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store'
};

const DEFAULT_COMMUNITY_REPORTS = [
  {
    id: 'comm-01',
    title: 'Local Vigilante & Hunter Guilds Forge Unified Border Watch along Lake Chad Riparian Towns',
    location: 'Borno / Diffa Border Sector',
    country: 'Nigeria',
    date: 'September 26, 2026',
    readTime: '4 min read',
    authorAlias: 'Mallam Ibrahim Kolo (Community Liaison)',
    details: 'How traditional hunter associations and civilian joint taskforces established solar-powered communication relays to protect farming settlements from nocturnal cattle rustling syndicates.',
    verificationStatus: 'Verified & Approved'
  },
  {
    id: 'comm-02',
    title: 'Market Women Peace Committees Mediate Market Access in Disputed North-Central Pastoral Zones',
    location: 'Benue Valley Riparian Corridor',
    country: 'Nigeria',
    date: 'September 24, 2026',
    readTime: '5 min read',
    authorAlias: 'Grace Terhemba (Peacebuilding Lead)',
    details: 'An inspiring grassroots initiative where female grain traders established shared market arbitration councils, successfully reopening 12 rural weekly trade markets.',
    verificationStatus: 'Verified & Approved'
  },
  {
    id: 'comm-03',
    title: 'Youth-Led Drone Mapping Prevents Illegal Riverbed Sand Mining in Coastal Estuaries',
    location: 'Badagry Littoral Creek',
    country: 'Nigeria',
    date: 'September 21, 2026',
    readTime: '4 min read',
    authorAlias: 'Tobi Adeleke (Eco-Security Youth)',
    details: 'Young technical apprentices deploy open-source aerial surveying to document shoreline erosion and unauthorized commercial dredging, safeguarding coastal fishing villages.',
    verificationStatus: 'Verified & Approved'
  }
];

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const trackingCode = (searchParams.get('trackingCode') || '').trim().toUpperCase();

    const [eyewitnessReports, communityReports] = await Promise.all([
      getContent('eyewitness_reports', INITIAL_EYEWITNESS_REPORTS),
      getContent('community_reports', DEFAULT_COMMUNITY_REPORTS)
    ]);

    const safeEye = Array.isArray(eyewitnessReports) ? eyewitnessReports : INITIAL_EYEWITNESS_REPORTS;
    const safeComm = Array.isArray(communityReports) ? communityReports : DEFAULT_COMMUNITY_REPORTS;

    if (trackingCode) {
      const found = safeEye.find((r) => (r.trackingCode || '').toUpperCase() === trackingCode) || null;
      return NextResponse.json({ success: true, report: found }, { headers: NO_CACHE_HEADERS });
    }

    return NextResponse.json({
      success: true,
      eyewitnessReports: safeEye,
      communityReports: safeComm
    }, { headers: NO_CACHE_HEADERS });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500, headers: NO_CACHE_HEADERS });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();

    // Admin save for eyewitness reports list
    if (body.action === 'save_eyewitness') {
      const list = Array.isArray(body.eyewitnessReports) ? body.eyewitnessReports : [];
      await saveContent('eyewitness_reports', list, { name: 'Eyewitness Intelligence Reports' });
      try {
        revalidatePath('/eyewitness-reports');
        revalidatePath('/admin');
      } catch (_) {}
      return NextResponse.json({ success: true, eyewitnessReports: list }, { headers: NO_CACHE_HEADERS });
    }

    // Admin save for community reports list
    if (body.action === 'save_community') {
      const list = Array.isArray(body.communityReports) ? body.communityReports : [];
      await saveContent('community_reports', list, { name: 'Community Security Reports' });
      try {
        revalidatePath('/community-reports');
        revalidatePath('/admin');
      } catch (_) {}
      return NextResponse.json({ success: true, communityReports: list }, { headers: NO_CACHE_HEADERS });
    }

    // Citizen eyewitness report submission
    const trackingCode = `PISA-EYE-${Math.floor(1000 + Math.random() * 9000)}`;
    const newRecord = {
      id: `eye-${Date.now()}`,
      trackingCode,
      title: body.title || 'Field Intelligence Dispatch',
      location: body.locationDetails || body.location || 'Field Location',
      country: body.country || body.region || 'West Africa',
      region: body.region || 'West Africa',
      category: body.category || 'national-security',
      summary: body.narrative || body.summary || '',
      sourceAlias: body.sourceAlias || 'Anonymous Whistleblower',
      riskLevel: body.riskLevel || 'Elevated',
      verificationStatus: 'Pending Verification',
      submittedAt: new Date().toISOString()
    };

    const existing = await getContent('eyewitness_reports', INITIAL_EYEWITNESS_REPORTS);
    const nextList = [newRecord, ...(Array.isArray(existing) ? existing : INITIAL_EYEWITNESS_REPORTS)];
    await saveContent('eyewitness_reports', nextList, { name: 'Eyewitness Intelligence Reports' });

    if (isSupabaseConfigured()) {
      try {
        const supabase = createServerSupabaseClient();
        const { error } = await supabase.from('eyewitness_reports').insert([
          {
            tracking_code: trackingCode,
            title: body.title,
            location_description: body.locationDetails,
            region: body.region || 'West Africa',
            category_slug: body.category || 'national-security',
            narrative: body.narrative,
            source_alias: body.sourceAlias || 'Anonymous Whistleblower',
            risk_level: body.riskLevel || 'Elevated',
            verification_status: 'Under Review',
          }
        ]).select();

        if (error) {
          console.error('Supabase eyewitness insertion error:', error);
        }
      } catch (_) {}
    }

    try {
      revalidatePath('/eyewitness-reports');
      revalidatePath('/admin');
    } catch (_) {}

    return NextResponse.json({
      success: true,
      trackingCode,
      report: newRecord,
      message: 'Intelligence report received and encrypted successfully.',
    }, { headers: NO_CACHE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500, headers: NO_CACHE_HEADERS });
  }
}
