import { getSupabaseAdminClient } from '@/lib/supabase-admin';
import { isValidUuid } from '@/lib/api/validation';

type AbuseSeverity = 'info' | 'warn' | 'error';

type AbuseLogInput = {
  request: Request;
  eventType: string;
  severity?: AbuseSeverity;
  detail?: Record<string, unknown>;
  listingId?: string;
};

export async function logAbuseEvent(input: AbuseLogInput): Promise<void> {
  try {
    const supabase = getSupabaseAdminClient();
    if (!supabase) return;

    const path = new URL(input.request.url).pathname;
    const ip = getClientIp(input.request);
    const userAgent = input.request.headers.get('user-agent') || null;

    await supabase.from('abuse_logs').insert({
      event_type: input.eventType,
      severity: input.severity || 'warn',
      request_path: path,
      ip_address: ip,
      user_agent: userAgent,
      listing_id: input.listingId && isValidUuid(input.listingId) ? input.listingId : null,
      detail: input.detail || {}
    });
  } catch {
    // Do not block user traffic on logging failures.
  }
}

export function getClientIp(request: Request): string {
  const cf = request.headers.get('cf-connecting-ip');
  if (cf) return cf;

  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp;

  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const [first] = forwarded.split(',');
    if (first?.trim()) return first.trim();
  }

  return 'unknown';
}
