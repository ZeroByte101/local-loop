import { NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase-admin';
import { isValidUuid, isValidVisitorFingerprint } from '@/lib/api/validation';
import { enforceRateLimit } from '@/lib/api/rate-limit';
import { logAbuseEvent } from '@/lib/api/abuse-log';

export async function GET(request: Request) {
  const limited = await enforceRateLimit(request, {
    scope: 'recommendations:read',
    limit: 120,
    windowMs: 5 * 60 * 1000
  });
  if (limited) {
    await logAbuseEvent({ request, eventType: 'rate_limit:recommendations_read', severity: 'warn' });
    return limited;
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ counts: {} });
  }

  const { data, error } = await supabase.from('recommendations').select('listing_id').limit(5000);
  if (error || !data) {
    return NextResponse.json({ counts: {} });
  }

  const counts = data.reduce<Record<string, number>>((acc, row) => {
    const id = String(row.listing_id);
    acc[id] = (acc[id] || 0) + 1;
    return acc;
  }, {});

  return NextResponse.json({ counts });
}

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, {
    scope: 'recommendations:create',
    limit: 60,
    windowMs: 5 * 60 * 1000
  });
  if (limited) {
    await logAbuseEvent({ request, eventType: 'rate_limit:recommendations_create', severity: 'warn' });
    return limited;
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Server write API is not configured' }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const visitorFingerprint = body?.visitorFingerprint;
  const listingId = body?.listingId;

  if (!isValidVisitorFingerprint(visitorFingerprint) || !isValidUuid(listingId)) {
    await logAbuseEvent({ request, eventType: 'validation:recommendations:invalid_payload', severity: 'warn', detail: { body } });
    return NextResponse.json({ error: 'Invalid recommendation payload' }, { status: 400 });
  }

  const { error } = await supabase
    .from('recommendations')
    .upsert({ visitor_fingerprint: visitorFingerprint, listing_id: listingId }, { onConflict: 'visitor_fingerprint,listing_id' });

  if (error) {
    await logAbuseEvent({
      request,
      eventType: 'db:recommendations:upsert_failed',
      severity: 'error',
      listingId,
      detail: { message: error.message }
    });
    return NextResponse.json({ error: 'Failed to save recommendation' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
