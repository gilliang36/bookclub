-- Book Club voting schema.
-- Safe to run in the same Supabase project as the Survivor site: every table
-- here starts with "bc_" so nothing collides. Run it once in the SQL editor.
--
-- As with Survivor, the app only talks to the database from the server using
-- the service role key. RLS is on with no policies so the public anon key
-- can't read or write anything.

create extension if not exists pgcrypto;

create table if not exists bc_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  -- hosting rotation order: 1 hosts, then 2, ... then back to 1
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists bc_rounds (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  -- setup: host is adding books; open: voting; closed: counted
  status text not null default 'setup' check (status in ('setup', 'open', 'closed')),
  revote_of uuid references bc_rounds(id) on delete set null,
  -- whose month it is: they choose the book options
  host_member_id uuid references bc_members(id) on delete set null,
  winner_book_id uuid,
  result jsonb,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create table if not exists bc_books (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references bc_rounds(id) on delete cascade,
  title text not null,
  author text,
  year int,
  cover_url text,
  synopsis text,
  source_id text,
  isbn text,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists bc_ballots (
  round_id uuid not null references bc_rounds(id) on delete cascade,
  member_id uuid not null references bc_members(id) on delete cascade,
  -- book ids, favorite first
  ranking uuid[] not null,
  updated_at timestamptz not null default now(),
  primary key (round_id, member_id)
);

create index if not exists bc_books_round_idx on bc_books(round_id);

alter table bc_members enable row level security;
alter table bc_rounds enable row level security;
alter table bc_books enable row level security;
alter table bc_ballots enable row level security;

insert into bc_members (name, sort)
select * from (values ('Baker', 1), ('Andra', 2), ('Gillian', 3), ('Kelsey', 4)) as v(name, sort)
where not exists (select 1 from bc_members);

-- Added later: an exact ID number, so Goodreads links open the right book.
alter table bc_books add column if not exists isbn text;

-- Upcoming meetings, copied in from the club's Google Calendar.
create table if not exists bc_meetings (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  host_name text,
  location text,
  calendar_event_id text unique,
  updated_at timestamptz not null default now()
);
alter table bc_meetings enable row level security;

-- Which club year a pick belongs to (used to group Past picks).
alter table bc_rounds add column if not exists club_year int;

-- Star ratings (1–5) for past reads; only averages are shown.
create table if not exists bc_ratings (
  book_id uuid not null references bc_books(id) on delete cascade,
  member_id uuid not null references bc_members(id) on delete cascade,
  stars numeric(2,1) not null check (stars between 0.5 and 5 and stars * 2 = floor(stars * 2)),
  updated_at timestamptz not null default now(),
  primary key (book_id, member_id)
);
alter table bc_ratings enable row level security;
