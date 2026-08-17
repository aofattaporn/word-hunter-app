-- word-hunter schema (already applied to Supabase project puuxfqllobvkxyrfvtmc)
-- Kept here for reference / re-applying to another project if needed.

create table games (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  created_by uuid references auth.users(id),
  created_at timestamptz default now()
);

create table word_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id), -- unused; kept nullable for old rows, notebook is public/no-auth now
  game_id uuid references games(id) not null,
  en text not null,
  th text not null,
  note text,
  pos text, -- part of speech: noun / verb / adjective / adverb / other, added later
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (game_id, en)
);

create table review_stats (
  id uuid primary key default gen_random_uuid(),
  word_id uuid references word_entries(id) on delete cascade not null,
  user_id uuid references auth.users(id), -- unused; kept nullable for old rows
  correct_count int default 0,
  incorrect_count int default 0,
  last_reviewed_at timestamptz,
  next_review_at timestamptz,
  unique (word_id)
);

create index word_entries_user_game_idx on word_entries (user_id, game_id);
create index review_stats_user_idx on review_stats (user_id);

alter table games enable row level security;
alter table word_entries enable row level security;
alter table review_stats enable row level security;

create policy "read all games" on games
  for select using (true);

create policy "create own custom games" on games
  for insert with check (auth.uid() = created_by);

-- public notebook: no auth, shared list, anyone with the publishable key can read/write
create policy "public words" on word_entries
  for all using (true) with check (true);

create policy "public review stats" on review_stats
  for all using (true) with check (true);

insert into games (slug, name) values
  ('dqm6', 'Dragon Quest Monsters VI');
