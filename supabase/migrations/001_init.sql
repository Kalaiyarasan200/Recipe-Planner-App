-- ==============================================================================
-- Migration: 001_init.sql
-- Description: Core Schema, Row Level Security (RLS), Triggers, and Storage
-- ==============================================================================

-- 1. PROFILES TABLE
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  created_at timestamptz default now() not null
);

-- 2. RECIPES TABLE
create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  description text,
  image_url text,
  source_url text,
  prep_minutes int default 0 not null,
  cook_minutes int default 0 not null,
  servings int default 2 not null,
  difficulty text check (difficulty in ('easy', 'medium', 'hard')),
  tags text[] default '{}'::text[] not null,
  steps jsonb default '[]'::jsonb not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- 3. RECIPE_INGREDIENTS TABLE
create table if not exists public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid references public.recipes(id) on delete cascade not null,
  name text not null,
  amount numeric,
  unit text,
  category text,
  position int default 0 not null
);

-- 4. MEAL_PLANS TABLE
create table if not exists public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  planned_date date not null,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  recipe_id uuid references public.recipes(id) on delete cascade,
  servings int default 2 not null,
  unique (user_id, planned_date, meal_type)
);

-- 5. SHOPPING_ITEMS TABLE
create table if not exists public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  amount numeric,
  unit text,
  category text,
  checked boolean default false not null,
  created_at timestamptz default now() not null
);

-- ==============================================================================
-- INDEXES FOR PERFORMANCE
-- ==============================================================================
create index if not exists idx_recipes_user_id on public.recipes(user_id);
create index if not exists idx_recipe_ingredients_recipe_id on public.recipe_ingredients(recipe_id);
create index if not exists idx_meal_plans_user_date on public.meal_plans(user_id, planned_date);
create index if not exists idx_shopping_items_user_id on public.shopping_items(user_id);

-- ==============================================================================
-- TABLE & SCHEMA PERMISSIONS (GRANTS)
-- Granting table access to authenticated and anon roles so RLS policies can take effect
-- ==============================================================================
grant usage on schema public to anon, authenticated;

grant all on table public.profiles to anon, authenticated;
grant all on table public.recipes to anon, authenticated;
grant all on table public.recipe_ingredients to anon, authenticated;
grant all on table public.meal_plans to anon, authenticated;
grant all on table public.shopping_items to anon, authenticated;

grant all on all sequences in schema public to anon, authenticated;

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ==============================================================================

-- Enable RLS on every table
alter table public.profiles enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.meal_plans enable row level security;
alter table public.shopping_items enable row level security;

-- PROFILES POLICIES
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can delete own profile" on public.profiles;
create policy "Users can delete own profile"
  on public.profiles for delete
  using (auth.uid() = id);

-- RECIPES POLICIES
drop policy if exists "Users can select own recipes" on public.recipes;
create policy "Users can select own recipes"
  on public.recipes for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own recipes" on public.recipes;
create policy "Users can insert own recipes"
  on public.recipes for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own recipes" on public.recipes;
create policy "Users can update own recipes"
  on public.recipes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own recipes" on public.recipes;
create policy "Users can delete own recipes"
  on public.recipes for delete
  using (auth.uid() = user_id);

-- RECIPE_INGREDIENTS POLICIES (Ownership verified through parent recipe)
drop policy if exists "Users can select recipe ingredients through recipe ownership" on public.recipe_ingredients;
create policy "Users can select recipe ingredients through recipe ownership"
  on public.recipe_ingredients for select
  using (
    exists (
      select 1 from public.recipes
      where recipes.id = recipe_ingredients.recipe_id
        and recipes.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert recipe ingredients through recipe ownership" on public.recipe_ingredients;
create policy "Users can insert recipe ingredients through recipe ownership"
  on public.recipe_ingredients for insert
  with check (
    exists (
      select 1 from public.recipes
      where recipes.id = recipe_ingredients.recipe_id
        and recipes.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update recipe ingredients through recipe ownership" on public.recipe_ingredients;
create policy "Users can update recipe ingredients through recipe ownership"
  on public.recipe_ingredients for update
  using (
    exists (
      select 1 from public.recipes
      where recipes.id = recipe_ingredients.recipe_id
        and recipes.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete recipe ingredients through recipe ownership" on public.recipe_ingredients;
create policy "Users can delete recipe ingredients through recipe ownership"
  on public.recipe_ingredients for delete
  using (
    exists (
      select 1 from public.recipes
      where recipes.id = recipe_ingredients.recipe_id
        and recipes.user_id = auth.uid()
    )
  );

-- MEAL_PLANS POLICIES
drop policy if exists "Users can select own meal plans" on public.meal_plans;
create policy "Users can select own meal plans"
  on public.meal_plans for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own meal plans" on public.meal_plans;
create policy "Users can insert own meal plans"
  on public.meal_plans for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own meal plans" on public.meal_plans;
create policy "Users can update own meal plans"
  on public.meal_plans for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own meal plans" on public.meal_plans;
create policy "Users can delete own meal plans"
  on public.meal_plans for delete
  using (auth.uid() = user_id);

-- SHOPPING_ITEMS POLICIES
drop policy if exists "Users can select own shopping items" on public.shopping_items;
create policy "Users can select own shopping items"
  on public.shopping_items for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own shopping items" on public.shopping_items;
create policy "Users can insert own shopping items"
  on public.shopping_items for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own shopping items" on public.shopping_items;
create policy "Users can update own shopping items"
  on public.shopping_items for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own shopping items" on public.shopping_items;
create policy "Users can delete own shopping items"
  on public.shopping_items for delete
  using (auth.uid() = user_id);

-- ==============================================================================
-- DATABASE TRIGGERS
-- ==============================================================================

-- 1. Trigger to automatically create a profile row when a new auth.users record is created
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, created_at)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    now()
  )
  on conflict (id) do update
  set full_name = coalesce(excluded.full_name, profiles.full_name);
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profile rows for any existing auth.users who registered before this migration
insert into public.profiles (id, full_name, created_at)
select id, coalesce(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', ''), created_at
from auth.users
on conflict (id) do nothing;

-- 2. Trigger to automatically update updated_at timestamp on recipes
create or replace function public.update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists update_recipes_updated_at on public.recipes;
create trigger update_recipes_updated_at
  before update on public.recipes
  for each row execute function public.update_updated_at_column();

-- ==============================================================================
-- STORAGE BUCKET: recipe-images
-- Public read, authenticated upload to own folder
-- ==============================================================================
insert into storage.buckets (id, name, public)
values ('recipe-images', 'recipe-images', true)
on conflict (id) do update set public = true;

-- Storage RLS policies
drop policy if exists "Public read recipe images" on storage.objects;
create policy "Public read recipe images"
  on storage.objects for select
  using (bucket_id = 'recipe-images');

drop policy if exists "Authenticated users can upload recipe images to own folder" on storage.objects;
create policy "Authenticated users can upload recipe images to own folder"
  on storage.objects for insert
  with check (
    bucket_id = 'recipe-images'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Authenticated users can update own recipe images" on storage.objects;
create policy "Authenticated users can update own recipe images"
  on storage.objects for update
  using (
    bucket_id = 'recipe-images'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Authenticated users can delete own recipe images" on storage.objects;
create policy "Authenticated users can delete own recipe images"
  on storage.objects for delete
  using (
    bucket_id = 'recipe-images'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
