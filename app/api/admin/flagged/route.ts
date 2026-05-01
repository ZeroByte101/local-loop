import { NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase-admin';
import { enforceRateLimit } from '@/lib/api/rate-limit';
import { logAbuseEvent } from '@/lib/api/abuse-log';

type FlaggedReport = {
  id: string;
  listing_id: string;
  reason: string;
  score: number;
  status: string;
  created_at: string;
  reporter_type: string;
  notes: string | null;
};

type ListingRow = {
  id: string;
  title: string;
  category: string;
  organizer: string;
  created_at: string;
};

export async function GET(request: Request) {
  const limited = await enforceRateLimit(request, {
    scope: 'admin:flagged:read',
    limit: 40,
    windowMs: 5 * 60 * 1000
  });
  if (limited) {
    await logAbuseEvent({ request, eventType: 'rate_limit:admin_flagged', severity: 'warn' });
    return limited;
  }

  const url = new URL(request.url);
  const key = url.searchParams.get('key') || request.headers.get('x-admin-key');
  if (!process.env.ADMIN_DASHBOARD_KEY || key !== process.env.ADMIN_DASHBOARD_KEY) {
    await logAbuseEvent({ request, eventType: 'auth:admin_flagged_denied', severity: 'warn' });
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ reports: [] });
  }

  const { data, error } = await supabase
    .from('listing_reports')
    .select('id, listing_id, reason, score, status, created_at, reporter_type, notes')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error || !data) {
    await logAbuseEvent({
      request,
      eventType: 'db:admin_flagged_fetch_failed',
      severity: 'error',
      detail: { message: error?.message }
    });
    return NextResponse.json({ reports: [] });
  }

  const reports = data as FlaggedReport[];
  const listingIds = Array.from(new Set(reports.map((report) => report.listing_id)));

  let listingMap = new Map<string, ListingRow>();
  if (listingIds.length) {
    const listingsResult = await supabase
      .from('listings')
      .select('id, title, category, organizer, created_at')
      .in('id', listingIds);

    if (listingsResult.data) {
      listingMap = new Map((listingsResult.data as ListingRow[]).map((listing) => [listing.id, listing]));
    }
  }

  return NextResponse.json({
    reports: reports.map((report) => ({
      ...report,
      listing: listingMap.get(report.listing_id) || null
    }))
  });
}
