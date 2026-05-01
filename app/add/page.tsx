'use client';

import { FormEvent, useEffect, useState } from 'react';
import { BottomNav } from '@/components/nav';
import { MapPanel } from '@/components/map-panel';
import { createListing, loadListings, saveListing } from '@/lib/storage';
import { Listing, ListingCategory } from '@/lib/types';

const categories: ListingCategory[] = ['event', 'food', 'repair', 'study', 'volunteer'];

export default function AddListingPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ListingCategory>('event');
  const [dateTime, setDateTime] = useState('');
  const [location, setLocation] = useState({ lat: 40.7128, lon: -74.006 });
  const [status, setStatus] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      const initial = await loadListings();
      if (active) setListings(initial);
    })();

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || !description.trim()) {
      setStatus('Please add a title and description before posting.');
      return;
    }

    const listing = createListing({
      title: title.trim(),
      description: description.trim(),
      category,
      dateTime: dateTime || new Date().toISOString(),
      latitude: location.lat,
      longitude: location.lon
    });
    await saveListing(listing);
    setListings((current) => [listing, ...current]);
    setStatus('Listing saved locally and added to your feed.');
    setTitle('');
    setDescription('');
    setDateTime('');
  }

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-4 pb-28 pt-4 sm:px-6 lg:px-8">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-soft">
        <p className="text-sm uppercase tracking-[0.4em] text-amber-200/80">Add Listing</p>
        <h1 className="mt-3 text-3xl font-semibold text-white">Post without login</h1>
        <p className="mt-2 text-slate-300">Pick a map location or use the defaults, then publish a neighborhood listing in seconds.</p>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <form onSubmit={handleSubmit} className="grid gap-4 rounded-3xl border border-white/10 bg-white/5 p-5 shadow-soft">
          <input
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              if (status) setStatus('');
            }}
            placeholder="Title"
            className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none placeholder:text-slate-500"
          />
          <textarea
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
              if (status) setStatus('');
            }}
            placeholder="Description"
            rows={5}
            className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none placeholder:text-slate-500"
          />
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value as ListingCategory)}
            className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none"
          >
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <input
            type="datetime-local"
            value={dateTime}
            onChange={(event) => setDateTime(event.target.value)}
            className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none"
          />

          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              step="0.000001"
              value={location.lat}
              onChange={(event) => setLocation((current) => ({ ...current, lat: Number(event.target.value) }))}
              className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none"
              placeholder="Latitude"
            />
            <input
              type="number"
              step="0.000001"
              value={location.lon}
              onChange={(event) => setLocation((current) => ({ ...current, lon: Number(event.target.value) }))}
              className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none"
              placeholder="Longitude"
            />
          </div>

          <button className="rounded-2xl bg-amber-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-300">
            Add listing
          </button>
          {status ? <p className="text-sm text-emerald-300">{status}</p> : null}
        </form>

        <div className="space-y-4">
          <MapPanel listings={listings} userLocation={location} onPickLocation={setLocation} />
          <div className="rounded-3xl border border-white/10 bg-white/5 p-5 text-sm text-slate-300 shadow-soft">
            Click the map to set coordinates when Mapbox is enabled, or adjust the latitude and longitude manually.
          </div>
        </div>
      </div>

      <BottomNav />
    </main>
  );
}
