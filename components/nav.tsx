import Link from 'next/link';

export function BottomNav() {
  return (
    <nav className="sticky bottom-4 z-30 mx-auto w-fit rounded-full border border-white/10 bg-slate-950/85 px-3 py-2 shadow-soft backdrop-blur">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
        <Link className="rounded-full px-4 py-2 transition hover:bg-white/10" href="/">
          Home
        </Link>
        <Link className="rounded-full px-4 py-2 transition hover:bg-white/10" href="/add">
          Add
        </Link>
        <Link className="rounded-full px-4 py-2 transition hover:bg-white/10" href="/saved">
          Saved
        </Link>
        <Link className="rounded-full px-4 py-2 transition hover:bg-white/10" href="/admin">
          Admin
        </Link>
      </div>
    </nav>
  );
}
