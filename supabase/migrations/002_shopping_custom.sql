-- ==============================================================================
-- Migration 002: Add is_custom column to shopping_items
-- Distinguishes user-added custom items from auto-generated meal plan items
-- ==============================================================================

alter table if exists public.shopping_items
  add column if not exists is_custom boolean default false not null;

create index if not exists idx_shopping_items_is_custom on public.shopping_items(user_id, is_custom);
