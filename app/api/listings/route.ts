import { NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase-admin';
import {
  isNonEmptyString,
  isValidCategory,
  isValidIsoDate,
  isValidLatitude,
  isValidLongitude,
  isValidUuid
} from '@/lib/api/validation';
import { enforceRateLimit } from '@/lib/api/rate-limit';
import { logAbuseEvent } from '@/lib/api/abuse-log';
import { evaluateListingSpam } from '@/lib/api/spam';
import type { Listing } from '@/lib/types';

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, {
    scope: 'listings:create',
    limit: 12,
    windowMs: 10 * 60 * 1000
  });
  if (limited) {
    await logAbuseEvent({ request, eventType: 'rate_limit:listings', severity: 'warn' });
    return limited;
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Server write API is not configured' }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const listing = body?.listing as Partial<Listing> | undefined;

  if (!listing || !isValidUuid(listing.id)) {
    await logAbuseEvent({ request, eventType: 'validation:listings:invalid_id', severity: 'warn', detail: { body } });
    return NextResponse.json({ error: 'Invalid listing payload' }, { status: 400 });
  }

  if (!isNonEmptyString(listing.title, 3, 120) || !isNonEmptyString(listing.description, 8, 1200)) {
    await logAbuseEvent({
      request,
      eventType: 'validation:listings:invalid_text',
      severity: 'warn',
      listingId: listing.id,
      detail: { title: listing.title, descriptionLength: listing.description?.length }
    });
    return NextResponse.json({ error: 'Invalid title or description' }, { status: 400 });
  }

  if (!isValidCategory(listing.category) || !isValidIsoDate(listing.dateTime)) {
    await logAbuseEvent({
      request,
      eventType: 'validation:listings:invalid_category_or_date',
      severity: 'warn',
      listingId: listing.id,
      detail: { category: listing.category, dateTime: listing.dateTime }
    });
    return NextResponse.json({ error: 'Invalid category or dateTime' }, { status: 400 });
  }

  if (!isValidLatitude(listing.latitude) || !isValidLongitude(listing.longitude)) {
    await logAbuseEvent({
      request,
      eventType: 'validation:listings:invalid_coordinates',
      severity: 'warn',
      listingId: listing.id,
      detail: { latitude: listing.latitude, longitude: listing.longitude }
    });
    return NextResponse.json({ error: 'Invalid coordinates' }, { status: 400 });
  }

  const row = {
    id: listing.id,
    title: listing.title.trim(),
    description: listing.description.trim(),
    category: listing.category,
    date_time: listing.dateTime,
    latitude: listing.latitude,
    longitude: listing.longitude,
    organizer: isNonEmptyString(listing.organizer, 2, 100) ? listing.organizer.trim() : 'Anonymous',
    verified: Boolean(listing.verified),
    upvotes: typeof listing.upvotes === 'number' ? Math.max(0, Math.floor(listing.upvotes)) : 0,
    created_at: isValidIsoDate(listing.createdAt) ? listing.createdAt : new Date().toISOString()
  };

  const { error } = await supabase.from('listings').upsert(row, { onConflict: 'id' });
  if (error) {
    await logAbuseEvent({
      request,
      eventType: 'db:listings:upsert_failed',
      severity: 'error',
      listingId: row.id,
      detail: { message: error.message }
    });
    return NextResponse.json({ error: 'Failed to store listing' }, { status: 500 });
  }

  const spam = evaluateListingSpam(row.title, row.description);
  if (spam.flagged) {
    await supabase.from('listing_reports').insert({
      listing_id: row.id,
      reason: spam.reasons.join(', '),
      score: spam.score,
      status: 'open',
      reporter_type: 'system',
      raw_payload: body || {}
    });
    await logAbuseEvent({
      request,
      eventType: 'spam:listing_flagged',
      severity: 'warn',
      listingId: row.id,
      detail: { score: spam.score, reasons: spam.reasons }
    });
  }

  return NextResponse.json({ ok: true });
}
