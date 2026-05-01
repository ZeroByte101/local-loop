import { Listing } from '@/lib/types';
import { formatRelativeTime, haversineDistanceMiles } from '@/lib/utils';

type Props = {
  listing: Listing;
  userLocation: { lat: number; lon: number } | null;
  saved: boolean;
  onToggleSave: (id: string) => void;
  onRecommend: (id: string) => void;
};

const labels: Record<Listing['category'], string> = {
  event: 'Event',
  food: 'Food',
  repair: 'Repair',
  study: 'Study',
  volunteer: 'Volunteer'
};

export function ListingCard({ listing, userLocation, saved, onToggleSave, onRecommend }: Props) {
  const distance = userLocation
    ? haversineDistanceMiles(userLocation.lat, userLocation.lon, listing.latitude, listing.longitude)
    : null;

  return (
    <article className="group rounded-3xl border border-white/10 bg-white/5 p-5 shadow-soft transition hover:-translate-y-0.5 hover:bg-white/[0.07]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-amber-200/80">{labels[listing.category]}</p>
          <h3 className="mt-2 text-lg font-semibold text-white">{listing.title}</h3>
        </div>
        <div className="rounded-full border border-white/10 px-3 py-1 text-sm text-slate-200">
          {distance ? `${distance.toFixed(1)} mi` : 'Near you'}
        </div>
      </div>

      <p className="mt-3 text-sm leading-6 text-slate-300">{listing.description}</p>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-300">
        <span className="rounded-full bg-white/10 px-3 py-1">{formatRelativeTime(listing.dateTime)}</span>
        <span className="rounded-full bg-white/10 px-3 py-1">{listing.verified ? 'Verified organizer' : 'Unverified'}</span>
        <span className="rounded-full bg-white/10 px-3 py-1">{listing.organizer}</span>
        <span className="rounded-full bg-white/10 px-3 py-1">{listing.upvotes} upvotes</span>
      </div>

      <div className="mt-5 flex items-center gap-3">
        <button
          onClick={() => onToggleSave(listing.id)}
          className="rounded-full bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
        >
          {saved ? 'Saved' : 'Save'}
        </button>
        <button
          onClick={() => onRecommend(listing.id)}
          className="rounded-full border border-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
        >
          Recommend
        </button>
      </div>
    </article>
  );
}
