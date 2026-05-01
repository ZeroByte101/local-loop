import { ListingCategory } from '@/lib/types';

const categories: (ListingCategory | 'all')[] = ['all', 'event', 'food', 'repair', 'study', 'volunteer'];

type Props = {
  category: ListingCategory | 'all';
  setCategory: (value: ListingCategory | 'all') => void;
  radius: number;
  setRadius: (value: number) => void;
  timeWindow: 'today' | 'week' | 'all';
  setTimeWindow: (value: 'today' | 'week' | 'all') => void;
};

export function FilterBar({ category, setCategory, radius, setRadius, timeWindow, setTimeWindow }: Props) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-4 shadow-soft">
      <div className="flex flex-wrap gap-2">
        {categories.map((item) => (
          <button
            key={item}
            onClick={() => setCategory(item)}
            className={`rounded-full px-4 py-2 text-sm transition ${
              category === item ? 'bg-white text-slate-950' : 'bg-white/10 text-slate-200 hover:bg-white/15'
            }`}
          >
            {item === 'all' ? 'All' : item}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="grid gap-2 text-sm text-slate-300">
          Date window
          <select
            value={timeWindow}
            onChange={(event) => setTimeWindow(event.target.value as Props['timeWindow'])}
            className="rounded-2xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none"
          >
            <option value="all">Any time</option>
            <option value="today">Today</option>
            <option value="week">This week</option>
          </select>
        </label>

        <label className="grid gap-2 text-sm text-slate-300">
          Distance radius: {radius} mi
          <input
            type="range"
            min={1}
            max={25}
            value={radius}
            onChange={(event) => setRadius(Number(event.target.value))}
          />
        </label>
      </div>
    </div>
  );
}
