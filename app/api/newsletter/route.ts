import { NextResponse } from 'next/server';
import { getSupabaseAdminClient } from '@/lib/supabase-admin';
import { isValidEmail } from '@/lib/api/validation';
import { enforceRateLimit } from '@/lib/api/rate-limit';
import { logAbuseEvent } from '@/lib/api/abuse-log';

export async function POST(request: Request) {
  const limited = await enforceRateLimit(request, {
    scope: 'newsletter:create',
    limit: 10,
    windowMs: 15 * 60 * 1000
  });
  if (limited) {
    await logAbuseEvent({ request, eventType: 'rate_limit:newsletter', severity: 'warn' });
    return limited;
  }

  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Server write API is not configured' }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const email = body?.email;
  if (!isValidEmail(email)) {
    await logAbuseEvent({ request, eventType: 'validation:newsletter:invalid_email', severity: 'warn', detail: { email } });
    return NextResponse.json({ error: 'Invalid email' }, { status: 400 });
  }

  const { error } = await supabase
    .from('newsletter_subscribers')
    .upsert({ email: String(email).trim().toLowerCase() }, { onConflict: 'email', ignoreDuplicates: true });

  if (error) {
    await logAbuseEvent({
      request,
      eventType: 'db:newsletter:upsert_failed',
      severity: 'error',
      detail: { message: error.message }
    });
    return NextResponse.json({ error: 'Failed to save email' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
