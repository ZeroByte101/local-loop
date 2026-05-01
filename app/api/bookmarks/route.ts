import { NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase-admin';
import { isValidUuid, isValidVisitorFingerprint } from '@/lib/api/validation';
import { enforceRateLimit } from '@/lib/api/rate-limit';
import { logAbuseEvent } from '@/lib/api/abuse-log';

export async function GET(request: Request) {
  const limited = await enforceRateLimit(request, {
    scope: 'bookmarks:read',
    limit: 150,
    windowMs: 5 * 60 * 1000
  });
  if (limited) {
    await logAbuseEvent({ request, eventType: 'rate_limit:bookmarks_read', severity: 'warn' });
    return limited;
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ listingIds: [] });
  }

  const url = new URL(request.url);
  const visitorFingerprint = url.searchParams.get('visitorFingerprint');
  if (!isValidVisitorFingerprint(visitorFingerprint)) {
    return NextResponse.json({ listingIds: [] });
  }

  const { data, error } = await supabase
    .from('bookmarks')
    .select('listing_id')
    .eq('visitor_fingerprint', visitorFingerprint)
    .limit(1000);

  if (error || !data) {
    return NextResponse.json({ listingIds: [] });
  }

  return NextResponse.json({ listingIds: data.map((row) => String(row.listing_id)) });
}

export async function POST(request: Request) {
  return upsertBookmark(request);
}

export async function DELETE(request: Request) {
  const limited = await enforceRateLimit(request, {
    scope: 'bookmarks:delete',
    limit: 60,
    windowMs: 5 * 60 * 1000
  });
  if (limited) {
    await logAbuseEvent({ request, eventType: 'rate_limit:bookmarks_delete', severity: 'warn' });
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
    await logAbuseEvent({ request, eventType: 'validation:bookmarks:invalid_payload', severity: 'warn', detail: { body } });
    return NextResponse.json({ error: 'Invalid bookmark payload' }, { status: 400 });
  }

  const { error } = await supabase
    .from('bookmarks')
    .delete()
    .eq('visitor_fingerprint', visitorFingerprint)
    .eq('listing_id', listingId);

  if (error) {
    await logAbuseEvent({
      request,
      eventType: 'db:bookmarks:delete_failed',
      severity: 'error',
      listingId,
      detail: { message: error.message }
    });
    return NextResponse.json({ error: 'Failed to delete bookmark' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

async function upsertBookmark(request: Request) {
  const limited = await enforceRateLimit(request, {
    scope: 'bookmarks:create',
    limit: 60,
    windowMs: 5 * 60 * 1000
  });
  if (limited) {
    await logAbuseEvent({ request, eventType: 'rate_limit:bookmarks_create', severity: 'warn' });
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
    await logAbuseEvent({ request, eventType: 'validation:bookmarks:invalid_payload', severity: 'warn', detail: { body } });
    return NextResponse.json({ error: 'Invalid bookmark payload' }, { status: 400 });
  }

  const { error } = await supabase
    .from('bookmarks')
    .upsert({ visitor_fingerprint: visitorFingerprint, listing_id: listingId }, { onConflict: 'visitor_fingerprint,listing_id' });

  if (error) {
    await logAbuseEvent({
      request,
      eventType: 'db:bookmarks:upsert_failed',
      severity: 'error',
      listingId,
      detail: { message: error.message }
    });
    return NextResponse.json({ error: 'Failed to save bookmark' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
