'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { BottomNav } from '@/components/nav';
import { FilterBar } from '@/components/filter-bar';
import { ListingCard } from '@/components/listing-card';
import { MapPanel } from '@/components/map-panel';
import { loadListings, loadRecommendationCounts, loadSavedIds, recommendListing, saveNewsletterEmail, toggleSavedId } from '@/lib/storage';
import { Listing, ListingCategory } from '@/lib/types';
import { getTrending, haversineDistanceMiles } from '@/lib/utils';

type ScoredListing = Listing & { effectiveScore: number };

export default function HomePage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [recommendations, setRecommendations] = useState<Record<string, number>>({});
  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [category, setCategory] = useState<ListingCategory | 'all'>('all');
  const [radius, setRadius] = useState(12);
  const [timeWindow, setTimeWindow] = useState<'today' | 'week' | 'all'>('all');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState('');

  useEffect(() => {
    let active = true;

    (async () => {
      const [initialListings, initialSaved, initialRecommendations] = await Promise.all([
        loadListings(),
        loadSavedIds(),
        loadRecommendationCounts()
      ]);
      if (!active) return;
      setListings(initialListings);
      setSavedIds(initialSaved);
      setRecommendations(initialRecommendations);
    })();

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({ lat: position.coords.latitude, lon: position.coords.longitude });
        },
        () => {
          setUserLocation({ lat: 40.7128, lon: -74.006 });
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    }

    return () => {
      active = false;
    };
  }, []);

  const decoratedListings = useMemo(() => {
    return listings.map((listing) => ({
      ...listing,
      effectiveScore: listing.upvotes + (recommendations[listing.id] || 0)
    }));
  }, [listings, recommendations]);

  const filtered = useMemo(() => {
    const now = Date.now();
    const oneDay = 1000 * 60 * 60 * 24;
    const oneWeek = oneDay * 7;

    return decoratedListings.filter((listing) => {
      const matchesCategory = category === 'all' || listing.category === category;
      const dateTime = new Date(listing.dateTime).getTime();
      const matchesTime =
        timeWindow === 'all' ||
        (timeWindow === 'today' && dateTime >= now - oneDay && dateTime <= now + oneDay) ||
        (timeWindow === 'week' && dateTime >= now - oneDay && dateTime <= now + oneWeek);
      const distance = userLocation
        ? haversineDistanceMiles(userLocation.lat, userLocation.lon, listing.latitude, listing.longitude)
        : null;
      const matchesRadius = distance === null ? true : distance <= radius;
      return matchesCategory && matchesTime && matchesRadius;
    });
  }, [category, decoratedListings, radius, timeWindow, userLocation]);

  const happeningNow = useMemo(
    () => filtered.filter((listing) => new Date(listing.dateTime).getTime() <= Date.now() + 1000 * 60 * 60 * 24),
    [filtered]
  );

  const trending = useMemo(() => getTrending(filtered) as ScoredListing[], [filtered]);

  async function handleToggleSave(id: string) {
    setSavedIds(await toggleSavedId(id));
  }

  async function handleRecommend(id: string) {
    setRecommendations(await recommendListing(id));
  }

  async function handleNewsletterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newsletterEmail.trim()) return;
    await saveNewsletterEmail(newsletterEmail.trim());
    setNewsletterEmail('');
    setNewsletterStatus('Signed up for the Local Loop newsletter.');
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-7xl flex-col px-4 pb-28 pt-4 sm:px-6 lg:px-8">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-soft backdrop-blur">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm uppercase tracking-[0.4em] text-amber-200/80">Local Loop</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              A real-time neighborhood feed for what’s happening and who can help nearby.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-slate-300">
              Discover live events, repair circles, study groups, food swaps, and volunteer work without needing to log in.
            </p>
          </div>

          <form onSubmit={handleNewsletterSubmit} className="grid gap-3 rounded-3xl border border-white/10 bg-slate-950/80 p-4 lg:w-[360px]">
            <div className="text-sm font-medium text-slate-200">Newsletter Signup</div>
            <input
              type="email"
              value={newsletterEmail}
              onChange={(event) => setNewsletterEmail(event.target.value)}
              placeholder="you@example.com"
              className="rounded-2xl border border-white/10 bg-slate-900 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500"
            />
            <button className="rounded-2xl bg-amber-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-300">
              Join the weekly digest
            </button>
            {newsletterStatus ? <p className="text-xs text-emerald-300">{newsletterStatus}</p> : null}
          </form>
        </div>
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <MapPanel listings={filtered} userLocation={userLocation} onPickLocation={setUserLocation} />

          <FilterBar
            category={category}
            setCategory={setCategory}
            radius={radius}
            setRadius={setRadius}
            timeWindow={timeWindow}
            setTimeWindow={setTimeWindow}
          />
        </div>

        <aside className="grid gap-6">
          <section className="rounded-3xl border border-white/10 bg-white/5 p-5 shadow-soft">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">Happening Now</h2>
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs text-emerald-200">Live + today</span>
            </div>
            <div className="mt-4 grid gap-3">
              {happeningNow.slice(0, 3).map((listing) => (
                <div key={listing.id} className="rounded-2xl border border-white/10 bg-slate-950/50 p-4">
                  <div className="text-sm font-medium text-white">{listing.title}</div>
                  <div className="mt-1 text-xs text-slate-400">{listing.category}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-3xl border border-white/10 bg-white/5 p-5 shadow-soft">
            <h2 className="text-lg font-semibold text-white">Trending</h2>
            <div className="mt-4 grid gap-3">
              {trending.slice(0, 3).map((listing) => (
                <div key={listing.id} className="rounded-2xl border border-white/10 bg-slate-950/50 p-4 text-sm text-slate-200">
                  <div className="font-medium text-white">{listing.title}</div>
                  <div className="mt-1 text-xs text-slate-400">{listing.effectiveScore} total recommendations</div>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </section>

      <section className="mt-6 grid gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">Neighborhood Feed</h2>
          <div className="text-sm text-slate-400">{filtered.length} listings</div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={{ ...listing, upvotes: listing.upvotes + (recommendations[listing.id] || 0) }}
              userLocation={userLocation}
              saved={savedIds.includes(listing.id)}
              onToggleSave={handleToggleSave}
              onRecommend={handleRecommend}
            />
          ))}
        </div>
      </section>

      <BottomNav />
    </main>
  );
}
