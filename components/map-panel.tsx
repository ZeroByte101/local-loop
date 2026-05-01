'use client';

import { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import type { Listing } from '@/lib/types';

type Props = {
  listings: Listing[];
  userLocation: { lat: number; lon: number } | null;
  onPickLocation: (coords: { lat: number; lon: number }) => void;
};

export function MapPanel({ listings, userLocation, onPickLocation }: Props) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstance = useRef<mapboxgl.Map | null>(null);
  const markerRefs = useRef<mapboxgl.Marker[]>([]);

  useEffect(() => {
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    if (!mapRef.current || !token) return;

    mapboxgl.accessToken = token;
    const center: [number, number] = userLocation
      ? [userLocation.lon, userLocation.lat]
      : [listings[0]?.longitude ?? -74.006, listings[0]?.latitude ?? 40.7128];

    mapInstance.current = new mapboxgl.Map({
      container: mapRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center,
      zoom: userLocation ? 13 : 12
    });

    mapInstance.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

    mapInstance.current.on('click', (event) => {
      onPickLocation({ lat: event.lngLat.lat, lon: event.lngLat.lng });
    });

    return () => {
      markerRefs.current.forEach((marker) => marker.remove());
      markerRefs.current = [];
      mapInstance.current?.remove();
      mapInstance.current = null;
    };
  }, [onPickLocation, userLocation]);

  useEffect(() => {
    if (!mapInstance.current || !userLocation) return;
    mapInstance.current.flyTo({ center: [userLocation.lon, userLocation.lat], zoom: 13 });
  }, [userLocation]);

  useEffect(() => {
    if (!mapInstance.current || !process.env.NEXT_PUBLIC_MAPBOX_TOKEN) return;

    markerRefs.current.forEach((marker) => marker.remove());
    markerRefs.current = [];

    listings.forEach((listing) => {
      const markerEl = document.createElement('div');
      markerEl.className = 'h-3 w-3 rounded-full bg-amber-400 shadow-lg shadow-amber-400/40';

      const marker = new mapboxgl.Marker(markerEl)
        .setLngLat([listing.longitude, listing.latitude])
        .setPopup(new mapboxgl.Popup({ offset: 18 }).setHTML(`<strong>${listing.title}</strong><p>${listing.description}</p>`))
        .addTo(mapInstance.current!);

      markerRefs.current.push(marker);
    });
  }, [listings]);

  return (
    <div className="overflow-hidden rounded-3xl border border-white/10 bg-white/5 shadow-soft">
      <div className="border-b border-white/10 px-4 py-3 text-sm text-slate-300">
        {process.env.NEXT_PUBLIC_MAPBOX_TOKEN ? 'Interactive Mapbox map' : 'Mapbox token missing - showing discovery feed only'}
      </div>
      <div ref={mapRef} className="min-h-[340px] w-full bg-slate-900" />
      {!process.env.NEXT_PUBLIC_MAPBOX_TOKEN ? (
        <div className="grid gap-3 p-4 text-sm text-slate-300 md:grid-cols-2">
          {listings.slice(0, 4).map((listing) => (
            <button
              key={listing.id}
              onClick={() => onPickLocation({ lat: listing.latitude, lon: listing.longitude })}
              className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-left transition hover:bg-white/10"
            >
              <div className="font-medium text-white">{listing.title}</div>
              <div className="text-xs text-slate-400">Tap to use this listing's location</div>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
