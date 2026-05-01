import { Listing, ListingCategory } from './types';
import { seedListings } from './data';
import { getSupabaseClient, isSupabaseConfigured } from './supabase';

const LISTINGS_KEY = 'local-loop:listings';
const SAVED_KEY = 'local-loop:saved';
const EMAILS_KEY = 'local-loop:emails';
const RECOMMEND_KEY = 'local-loop:recommendations';
const RECOMMENDED_IDS_KEY = 'local-loop:recommended-ids';
const VISITOR_KEY = 'local-loop:visitor-id';

type ListingRow = {
  id: string;
  title: string;
  description: string;
  category: ListingCategory;
  date_time: string;
  latitude: number;
  longitude: number;
  organizer: string;
  verified: boolean;
  upvotes: number;
  created_at: string;
};

const isBrowser = typeof window !== 'undefined';

export async function loadListings(): Promise<Listing[]> {
  if (!isBrowser) return seedListings;

  const localListings = loadUserListings();

  if (!isSupabaseConfigured()) {
    return mergeListings(localListings, seedListings);
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('listings')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(250);

  if (error || !data) {
    return mergeListings(localListings, seedListings);
  }

  const remote = (data as ListingRow[]).map(mapRowToListing);
  return mergeListings(localListings, remote, seedListings);
}

export async function saveListing(listing: Listing): Promise<void> {
  const existing = loadUserListings();
  existing.unshift(listing);
  window.localStorage.setItem(LISTINGS_KEY, JSON.stringify(existing));

  if (!isSupabaseConfigured()) return;
  await callApi('/api/listings', {
    method: 'POST',
    body: JSON.stringify({ listing })
  });
}

export async function loadSavedIds(): Promise<string[]> {
  if (!isBrowser) return [];

  const localSaved = readStringArray(SAVED_KEY);
  if (!isSupabaseConfigured()) return localSaved;

  const response = await callApi<{ listingIds: string[] }>(
    `/api/bookmarks?visitorFingerprint=${encodeURIComponent(getVisitorId())}`,
    { method: 'GET' }
  );

  if (!response?.listingIds?.length) return localSaved;

  return Array.from(new Set([...response.listingIds, ...localSaved]));
}

export async function toggleSavedId(id: string): Promise<string[]> {
  const current = await loadSavedIds();
  const next = current.includes(id) ? current.filter((savedId) => savedId !== id) : [id, ...current];
  window.localStorage.setItem(SAVED_KEY, JSON.stringify(next));

  if (!isSupabaseConfigured()) return next;

  const visitorId = getVisitorId();
  if (!isUuid(id)) return next;

  if (current.includes(id)) {
    await callApi('/api/bookmarks', {
      method: 'DELETE',
      body: JSON.stringify({ visitorFingerprint: visitorId, listingId: id })
    });
  } else {
    await callApi('/api/bookmarks', {
      method: 'POST',
      body: JSON.stringify({ visitorFingerprint: visitorId, listingId: id })
    });
  }

  return next;
}

export async function loadRecommendationCounts(): Promise<Record<string, number>> {
  if (!isBrowser) return {};

  const localCounts = readCounts(RECOMMEND_KEY);
  if (!isSupabaseConfigured()) return localCounts;

  const response = await callApi<{ counts: Record<string, number> }>('/api/recommendations', {
    method: 'GET'
  });
  if (!response?.counts) return localCounts;
  return mergeCounts(response.counts, localCounts);
}

export async function recommendListing(id: string): Promise<Record<string, number>> {
  const recommendedIds = new Set(readStringArray(RECOMMENDED_IDS_KEY));
  const localCounts = readCounts(RECOMMEND_KEY);
  let createdLocal = false;
  if (!recommendedIds.has(id)) {
    recommendedIds.add(id);
    window.localStorage.setItem(RECOMMENDED_IDS_KEY, JSON.stringify(Array.from(recommendedIds)));
    const next = { ...localCounts, [id]: (localCounts[id] || 0) + 1 };
    window.localStorage.setItem(RECOMMEND_KEY, JSON.stringify(next));
    createdLocal = true;
  }

  if (!isSupabaseConfigured()) {
    return readCounts(RECOMMEND_KEY);
  }

  if (createdLocal && isUuid(id)) {
    await callApi('/api/recommendations', {
      method: 'POST',
      body: JSON.stringify({ visitorFingerprint: getVisitorId(), listingId: id })
    });
  }

  return loadRecommendationCounts();
}

export async function saveNewsletterEmail(email: string): Promise<void> {
  if (!isBrowser) return;
  const current = typeof window === 'undefined' ? [] : JSON.parse(window.localStorage.getItem(EMAILS_KEY) || '[]');
  const next = Array.isArray(current) ? [...new Set([email, ...current])] : [email];
  window.localStorage.setItem(EMAILS_KEY, JSON.stringify(next));

  if (!isSupabaseConfigured()) return;
  await callApi('/api/newsletter', {
    method: 'POST',
    body: JSON.stringify({ email })
  });
}

function loadUserListings(): Listing[] {
  if (!isBrowser) return [];
  try {
    return JSON.parse(window.localStorage.getItem(LISTINGS_KEY) || '[]') as Listing[];
  } catch {
    return [];
  }
}

function readStringArray(key: string): string[] {
  if (!isBrowser) return [];
  try {
    const value = JSON.parse(window.localStorage.getItem(key) || '[]') as string[];
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function readCounts(key: string): Record<string, number> {
  if (!isBrowser) return {};
  try {
    return JSON.parse(window.localStorage.getItem(key) || '{}') as Record<string, number>;
  } catch {
    return {};
  }
}

function getVisitorId(): string {
  const existing = window.localStorage.getItem(VISITOR_KEY);
  if (existing) return existing;

  const generated = crypto.randomUUID();
  window.localStorage.setItem(VISITOR_KEY, generated);
  return generated;
}

function mapRowToListing(row: ListingRow): Listing {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    dateTime: row.date_time,
    latitude: row.latitude,
    longitude: row.longitude,
    organizer: row.organizer,
    verified: row.verified,
    upvotes: row.upvotes,
    createdAt: row.created_at
  };
}

function mergeListings(...groups: Listing[][]): Listing[] {
  const byId = new Map<string, Listing>();
  for (const group of groups) {
    for (const listing of group) {
      if (!byId.has(listing.id)) byId.set(listing.id, listing);
    }
  }

  return Array.from(byId.values()).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}

function mergeCounts(primary: Record<string, number>, secondary: Record<string, number>): Record<string, number> {
  const merged: Record<string, number> = { ...secondary };
  for (const [id, count] of Object.entries(primary)) {
    merged[id] = Math.max(count, merged[id] || 0);
  }
  return merged;
}

async function callApi<T>(url: string, init: RequestInit): Promise<T | null> {
  try {
    const response = await fetch(url, {
      ...init,
      headers: {
        'content-type': 'application/json',
        ...(init.headers || {})
      }
    });

    if (!response.ok) return null;
    if (response.status === 204) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function createListing(input: {
  title: string;
  description: string;
  category: ListingCategory;
  dateTime: string;
  latitude: number;
  longitude: number;
}): Listing {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: input.title,
    description: input.description,
    category: input.category,
    dateTime: input.dateTime,
    latitude: input.latitude,
    longitude: input.longitude,
    organizer: 'Anonymous',
    verified: false,
    upvotes: 0,
    createdAt: now
  };
}

export function rankTrending(listings: Listing[]): Listing[] {
  return [...listings].sort((a, b) => b.upvotes - a.upvotes);
}
