-- REALITY ENGINE — Initial Supabase / PostgreSQL Schema
-- Apply via Supabase CLI or SQL Editor when connecting persistent storage.

create table if not exists public.world_graphs (
  id text primary key check (id ~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$'),
  root_world_id text not null check (root_world_id ~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$'),
  title text not null check (char_length(title) between 1 and 120),
  graph_json jsonb not null,
  owner_id uuid references auth.users (id) on delete set null,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_world_graphs_updated_at
  on public.world_graphs (updated_at desc);

create index if not exists idx_world_graphs_owner_id
  on public.world_graphs (owner_id)
  where owner_id is not null;

create table if not exists public.world_index (
  world_id text primary key check (world_id ~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$'),
  graph_id text not null references public.world_graphs (id) on delete cascade,
  plan_json jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_world_index_graph_id
  on public.world_index (graph_id);

create table if not exists public.generation_jobs (
  id text primary key check (id ~ '^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$'),
  status text not null check (status in ('queued', 'generating', 'validating', 'completed', 'failed')),
  provider text not null check (provider in ('mock', 'gemini', 'openai', 'anthropic')),
  result_graph_id text references public.world_graphs (id) on delete set null,
  job_json jsonb not null,
  owner_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_generation_jobs_updated_at
  on public.generation_jobs (updated_at desc);

create table if not exists public.world_bookmarks (
  user_id uuid not null references auth.users (id) on delete cascade,
  graph_id text not null references public.world_graphs (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, graph_id)
);

-- Keep updated_at current on row mutations
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_world_graphs_updated_at on public.world_graphs;
create trigger trg_world_graphs_updated_at
  before update on public.world_graphs
  for each row execute function public.set_updated_at();

drop trigger if exists trg_generation_jobs_updated_at on public.generation_jobs;
create trigger trg_generation_jobs_updated_at
  before update on public.generation_jobs
  for each row execute function public.set_updated_at();

-- Enable Row Level Security across all user-facing tables
alter table public.world_graphs enable row level security;
alter table public.world_index enable row level security;
alter table public.generation_jobs enable row level security;
alter table public.world_bookmarks enable row level security;

-- Public graphs are readable by anyone; private graphs only by their owner
drop policy if exists "world_graphs_read_public_or_owner" on public.world_graphs;
create policy "world_graphs_read_public_or_owner"
  on public.world_graphs
  for select
  using (is_public = true or auth.uid() = owner_id);

drop policy if exists "world_graphs_insert_owner" on public.world_graphs;
create policy "world_graphs_insert_owner"
  on public.world_graphs
  for insert
  with check (auth.uid() = owner_id);

drop policy if exists "world_graphs_update_owner" on public.world_graphs;
create policy "world_graphs_update_owner"
  on public.world_graphs
  for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "world_graphs_delete_owner" on public.world_graphs;
create policy "world_graphs_delete_owner"
  on public.world_graphs
  for delete
  using (auth.uid() = owner_id);

-- World index inherits read access from its parent graph
drop policy if exists "world_index_read_via_graph" on public.world_index;
create policy "world_index_read_via_graph"
  on public.world_index
  for select
  using (
    exists (
      select 1 from public.world_graphs g
      where g.id = world_index.graph_id
        and (g.is_public = true or g.owner_id = auth.uid())
    )
  );

-- Generation jobs readable/writable only by their owner (service role bypasses RLS)
drop policy if exists "generation_jobs_owner_all" on public.generation_jobs;
create policy "generation_jobs_owner_all"
  on public.generation_jobs
  for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- Bookmarks strictly private per user
drop policy if exists "world_bookmarks_owner_all" on public.world_bookmarks;
create policy "world_bookmarks_owner_all"
  on public.world_bookmarks
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
