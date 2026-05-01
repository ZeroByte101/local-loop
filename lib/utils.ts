import { Listing } from './types';

export function haversineDistanceMiles(
  fromLat: number,
  fromLon: number,
  toLat: number,
  toLon: number
): number {
  const rad = (value: number) => (value * Math.PI) / 180;
  const earthRadius = 3958.8;
  const dLat = rad(toLat - fromLat);
  const dLon = rad(toLon - fromLon);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(fromLat)) * Math.cos(rad(toLat)) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(a));
}

export function formatRelativeTime(dateTime: string): string {
  const time = new Date(dateTime).getTime() - Date.now();
  const hours = Math.round(Math.abs(time) / (1000 * 60 * 60));
  if (hours < 1) return 'now';
  if (time >= 0) return `in ${hours}h`;
  return `${hours}h ago`;
}

export function getTrending(listings: Listing[]): Listing[] {
  return [...listings].sort((a, b) => b.upvotes - a.upvotes).slice(0, 3);
}
