import { NextResponse } from 'next/server';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

type RateLimitOptions = {
  scope: string;
  limit: number;
  windowMs: number;
};

type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();
let lastCleanupAt = 0;
const limiterCache = new Map<string, Ratelimit>();

let redis: Redis | null = null;
if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
  redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN
  });
}

export async function enforceRateLimit(request: Request, options: RateLimitOptions): Promise<NextResponse | null> {
  if (redis) {
    return enforceUpstashRateLimit(request, options);
  }

  return enforceMemoryRateLimit(request, options);
}

function enforceMemoryRateLimit(request: Request, options: RateLimitOptions): NextResponse | null {
  const now = Date.now();
  cleanupBuckets(now);

  const ip = getClientIp(request);
  const key = `${options.scope}:${ip}`;
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + options.windowMs });
    return null;
  }

  if (existing.count >= options.limit) {
    const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return NextResponse.json(
      { error: 'Too many requests. Please try again soon.' },
      {
        status: 429,
        headers: {
          'retry-after': String(retryAfterSeconds)
        }
      }
    );
  }

  existing.count += 1;
  buckets.set(key, existing);
  return null;
}

async function enforceUpstashRateLimit(request: Request, options: RateLimitOptions): Promise<NextResponse | null> {
  const limiterKey = `${options.scope}:${options.limit}:${options.windowMs}`;
  const identifier = getClientIp(request);
  const limiter = getLimiter(limiterKey, options);

  const result = await limiter.limit(identifier);
  if (result.success) return null;

  const retryAfterSeconds = Math.max(1, Math.ceil((result.reset - Date.now()) / 1000));
  return NextResponse.json(
    { error: 'Too many requests. Please try again soon.' },
    {
      status: 429,
      headers: {
        'retry-after': String(retryAfterSeconds)
      }
    }
  );
}

function getLimiter(cacheKey: string, options: RateLimitOptions): Ratelimit {
  const existing = limiterCache.get(cacheKey);
  if (existing) return existing;

  const seconds = Math.max(1, Math.ceil(options.windowMs / 1000));
  const limiter = new Ratelimit({
    redis: redis!,
    limiter: Ratelimit.slidingWindow(options.limit, `${seconds} s`),
    prefix: `localloop:${options.scope}`,
    analytics: true
  });
  limiterCache.set(cacheKey, limiter);
  return limiter;
}

function getClientIp(request: Request): string {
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

function cleanupBuckets(now: number) {
  if (now - lastCleanupAt < 60_000) return;
  lastCleanupAt = now;

  for (const [key, bucket] of buckets.entries()) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}
