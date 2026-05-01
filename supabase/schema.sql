create extension if not exists "pgcrypto";

create table if not exists listings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  category text not null check (category in ('event', 'food', 'repair', 'study', 'volunteer')),
  date_time timestamptz not null,
  latitude double precision not null,
  longitude double precision not null,
  organizer text not null default 'Anonymous',
  verified boolean not null default false,
  upvotes integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists bookmarks (
  id uuid primary key default gen_random_uuid(),
  visitor_fingerprint text not null,
  listing_id uuid not null references listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (visitor_fingerprint, listing_id)
);

create table if not exists recommendations (
  id uuid primary key default gen_random_uuid(),
  visitor_fingerprint text not null,
  listing_id uuid not null references listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (visitor_fingerprint, listing_id)
);

create table if not exists listing_reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  reason text not null,
  score integer not null default 0,
  status text not null default 'open',
  reporter_type text not null default 'system',
  notes text,
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists abuse_logs (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  severity text not null default 'warn',
  request_path text,
  ip_address text,
  user_agent text,
  listing_id uuid references listings(id) on delete set null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_listings_created_at on listings (created_at desc);
create index if not exists idx_listings_date_time on listings (date_time);
create index if not exists idx_bookmarks_listing_id on bookmarks (listing_id);
create index if not exists idx_recommendations_listing_id on recommendations (listing_id);
create index if not exists idx_listing_reports_listing_id on listing_reports (listing_id);
create index if not exists idx_listing_reports_created_at on listing_reports (created_at desc);
create index if not exists idx_abuse_logs_created_at on abuse_logs (created_at desc);
create index if not exists idx_abuse_logs_event_type on abuse_logs (event_type);

alter table listings enable row level security;
alter table newsletter_subscribers enable row level security;
alter table bookmarks enable row level security;
alter table recommendations enable row level security;
alter table listing_reports enable row level security;
alter table abuse_logs enable row level security;

drop policy if exists "Public can insert listings" on listings;
drop policy if exists "Public can insert subscribers" on newsletter_subscribers;
drop policy if exists "Public can read bookmarks" on bookmarks;
drop policy if exists "Public can create bookmarks" on bookmarks;
drop policy if exists "Public can delete bookmarks" on bookmarks;
drop policy if exists "Public can read recommendations" on recommendations;
drop policy if exists "Public can create recommendations" on recommendations;

create policy "Public can read listings"
on listings for select
using (true);
