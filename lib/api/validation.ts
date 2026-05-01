import type { ListingCategory } from '@/lib/types';

const categorySet = new Set<ListingCategory>(['event', 'food', 'repair', 'study', 'volunteer']);

export function isNonEmptyString(value: unknown, min = 1, max = 300): value is string {
  return typeof value === 'string' && value.trim().length >= min && value.trim().length <= max;
}

export function isValidCategory(value: unknown): value is ListingCategory {
  return typeof value === 'string' && categorySet.has(value as ListingCategory);
}

export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed);
}

export function isValidLatitude(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= -90 && value <= 90;
}

export function isValidLongitude(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= -180 && value <= 180;
}

export function isValidUuid(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  );
}

export function isValidVisitorFingerprint(value: unknown): value is string {
  return typeof value === 'string' && /^[a-zA-Z0-9-]{16,80}$/.test(value);
}

export function isValidEmail(value: unknown): value is string {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
