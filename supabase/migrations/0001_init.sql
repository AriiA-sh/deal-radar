-- Deal Radar MVP schema
-- Run in Supabase SQL Editor

create extension if not exists "pgcrypto";

-- ---------- users (profile) ----------
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  phone text,
  created_at timestamptz not null default now()
);

alter table public.users enable row level security;

drop policy if exists "users_own_profile" on public.users;
create policy "users_own_profile" on public.users
  for all using (id = auth.uid()) with check (id = auth.uid());

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------- customers ----------
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.users(id) on delete cascade,
  name text not null,
  phone text,
  intent text not null default 'buy' check (intent in ('buy','rent')),
  budget_min bigint not null default 0 check (budget_min >= 0),
  budget_max bigint not null default 0 check (budget_max >= 0),
  areas text[] not null default '{}',
  property_type text not null default 'apartment',
  min_area_m2 int check (min_area_m2 is null or min_area_m2 >= 0),
  bedrooms int check (bedrooms is null or bedrooms >= 0),
  parking_required boolean not null default false,
  must_haves text[] not null default '{}',
  deal_stage text not null default 'new_lead'
    check (deal_stage in ('new_lead','needs_assessment','file_proposed','visited','negotiation','waiting','won','lost')),
  score int not null default 0 check (score between 0 and 100),
  last_interaction_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_customers_owner on public.customers(owner_user_id);
create index if not exists idx_customers_stage on public.customers(deal_stage);
create index if not exists idx_customers_score on public.customers(score desc);

-- ---------- properties ----------
create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  area text not null default '',
  neighborhood text not null default '',
  price bigint not null default 0 check (price >= 0),
  area_m2 int not null default 0 check (area_m2 >= 0),
  bedrooms int not null default 0 check (bedrooms >= 0),
  floor int,
  parking boolean not null default false,
  age_years int not null default 0 check (age_years >= 0),
  features text[] not null default '{}',
  status text not null default 'available'
    check (status in ('available','reserved','sold','rented','inactive')),
  created_at timestamptz not null default now()
);

create index if not exists idx_properties_owner on public.properties(owner_user_id);
create index if not exists idx_properties_status on public.properties(status);

-- ---------- interactions ----------
create table if not exists public.interactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  property_id uuid references public.properties(id) on delete set null,
  type text not null check (type in ('call','visit','meeting','message')),
  outcome text not null check (outcome in ('positive','neutral','negative')),
  objection text not null default 'none'
    check (objection in ('price','location','condition','legal','other','none')),
  notes text not null default '',
  ai_signals jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_interactions_customer on public.interactions(customer_id, created_at desc);

-- ---------- match_scores ----------
create table if not exists public.match_scores (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  score int not null default 0 check (score between 0 and 100),
  reasons_json jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (customer_id, property_id)
);

create index if not exists idx_match_scores_customer on public.match_scores(customer_id, score desc);

-- ---------- tasks ----------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete cascade,
  property_id uuid references public.properties(id) on delete set null,
  title text not null,
  priority text not null default 'medium' check (priority in ('high','medium','low')),
  due_date date,
  status text not null default 'open' check (status in ('open','done','cancelled')),
  source text not null default 'system',
  created_at timestamptz not null default now()
);

create index if not exists idx_tasks_user_status on public.tasks(user_id, status);

-- ---------- score_snapshots ----------
create table if not exists public.score_snapshots (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  score int not null default 0,
  factors_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_snapshots_customer on public.score_snapshots(customer_id, created_at desc);

-- ============================================================
-- Row Level Security: each user only sees their own data
-- ============================================================
alter table public.customers enable row level security;
alter table public.properties enable row level security;
alter table public.interactions enable row level security;
alter table public.match_scores enable row level security;
alter table public.tasks enable row level security;
alter table public.score_snapshots enable row level security;

drop policy if exists "customers_owner_all" on public.customers;
create policy "customers_owner_all" on public.customers
  for all using (owner_user_id = auth.uid()) with check (owner_user_id = auth.uid());

drop policy if exists "properties_owner_all" on public.properties;
create policy "properties_owner_all" on public.properties
  for all using (owner_user_id = auth.uid()) with check (owner_user_id = auth.uid());

drop policy if exists "interactions_owner_all" on public.interactions;
create policy "interactions_owner_all" on public.interactions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "match_scores_owner_all" on public.match_scores;
create policy "match_scores_owner_all" on public.match_scores
  for all
  using (exists (
    select 1 from public.customers c
    where c.id = match_scores.customer_id and c.owner_user_id = auth.uid()
  ));

drop policy if exists "tasks_owner_all" on public.tasks;
create policy "tasks_owner_all" on public.tasks
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "snapshots_owner_all" on public.score_snapshots;
create policy "snapshots_owner_all" on public.score_snapshots
  for all
  using (exists (
    select 1 from public.customers c
    where c.id = score_snapshots.customer_id and c.owner_user_id = auth.uid()
  ));
