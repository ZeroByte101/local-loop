'use client';

import { useEffect, useMemo, useState } from 'react';
import { BottomNav } from '@/components/nav';
import { ListingCard } from '@/components/listing-card';
import { loadListings, loadRecommendationCounts, loadSavedIds, recommendListing, toggleSavedId } from '@/lib/storage';
import { Listing } from '@/lib/types';

export default function SavedPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [recommendations, setRecommendations] = useState<Record<string, number>>({});
  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number } | null>(null);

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
      navigator.geolocation.getCurrentPosition((position) => {
        setUserLocation({ lat: position.coords.latitude, lon: position.coords.longitude });
      });
    }

    return () => {
      active = false;
    };
  }, []);

  const savedListings = useMemo(() => listings.filter((listing) => savedIds.includes(listing.id)), [listings, savedIds]);

  async function handleToggleSave(id: string) {
    setSavedIds(await toggleSavedId(id));
  }

  async function handleRecommend(id: string) {
    setRecommendations(await recommendListing(id));
  }

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 pb-28 pt-4 sm:px-6 lg:px-8">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-soft">
        <p className="text-sm uppercase tracking-[0.4em] text-amber-200/80">Saved</p>
        <h1 className="mt-3 text-3xl font-semibold text-white">Your bookmarked listings</h1>
        <p className="mt-2 text-slate-300">A lightweight saved list stored locally on your device.</p>
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        {savedListings.length ? (
          savedListings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={{ ...listing, upvotes: listing.upvotes + (recommendations[listing.id] || 0) }}
              userLocation={userLocation}
              saved
              onToggleSave={handleToggleSave}
              onRecommend={handleRecommend}
            />
          ))
        ) : (
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6 text-slate-300 shadow-soft">
            No saved items yet. Go back to Home and bookmark a few listings.
          </div>
        )}
      </section>

      <BottomNav />
    </main>
  );
}
