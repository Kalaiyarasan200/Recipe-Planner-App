-- ==============================================================================
-- Demo Account Seed Script
-- Populates 8 sample recipes, a week of meal plans, and a sample shopping list
-- Run in Supabase SQL Editor after creating or identifying the demo user
-- ==============================================================================

do $$
declare
  demo_user_id uuid;
  recipe1_id uuid := gen_random_uuid();
  recipe2_id uuid := gen_random_uuid();
  recipe3_id uuid := gen_random_uuid();
  recipe4_id uuid := gen_random_uuid();
  recipe5_id uuid := gen_random_uuid();
  recipe6_id uuid := gen_random_uuid();
  recipe7_id uuid := gen_random_uuid();
  recipe8_id uuid := gen_random_uuid();
  monday_date date := date_trunc('week', current_date)::date;
begin
  -- Find demo user id or current authenticated user
  select id into demo_user_id from auth.users where email = 'demo@recipeplanner.app' limit 1;

  if demo_user_id is null then
    select id into demo_user_id from auth.users limit 1;
  end if;

  if demo_user_id is not null then
    -- Clean previous demo data for clean slate
    delete from public.meal_plans where user_id = demo_user_id;
    delete from public.shopping_items where user_id = demo_user_id;
    delete from public.recipes where user_id = demo_user_id;

    -- 1. Insert 8 Demo Recipes
    insert into public.recipes (id, user_id, title, description, image_url, prep_minutes, cook_minutes, servings, difficulty, tags, steps)
    values
      (recipe1_id, demo_user_id, 'Creamy Tuscan Garlic Chicken Pasta', 'Tender pan-seared chicken breast smothered in velvety sun-dried tomato cream sauce.', 'https://images.unsplash.com/photo-1621996346565-e3d5d62817d2?auto=format&fit=crop&w=1200&q=80', 15, 25, 4, 'medium', array['Pasta', 'Italian', 'High-Protein', 'Dinner'], '["Boil penne until al dente.", "Sear chicken with Italian herbs.", "Simmer cream, garlic, and parmesan.", "Toss pasta and chicken together."]'::jsonb),
      (recipe2_id, demo_user_id, 'Mediterranean Crisp Chickpea Salad', 'Refreshing cucumber, cherry tomatoes, kalamata olives, and feta vinaigrette.', 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=1200&q=80', 12, 0, 2, 'easy', array['Salad', 'Vegetarian', 'Quick', 'Healthy'], '["Rinse and dry chickpeas.", "Chop cucumber and halve tomatoes.", "Whisk lemon herb vinaigrette.", "Toss together and crumble feta on top."]'::jsonb),
      (recipe3_id, demo_user_id, 'Rich Coconut Chickpea & Sweet Potato Curry', 'Fragrant golden curry with sweet potatoes, chickpeas, and baby spinach.', 'https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?auto=format&fit=crop&w=1200&q=80', 15, 25, 4, 'medium', array['Curry', 'Vegan', 'Dinner', 'Comfort Food'], '["Sauté onions, ginger, and curry paste.", "Add sweet potato chunks and coconut milk.", "Simmer until tender, then fold in spinach."]'::jsonb),
      (recipe4_id, demo_user_id, 'Fluffy Vanilla Protein Pancakes', 'Golden pancakes packed with protein, served with maple syrup and berries.', 'https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&w=1200&q=80', 10, 15, 2, 'easy', array['Breakfast', 'High-Protein', 'Quick'], '["Whisk oats, protein powder, eggs, and milk.", "Cook on hot griddle 2 mins per side.", "Stack and serve with berries."]'::jsonb),
      (recipe5_id, demo_user_id, 'Antioxidant Wild Berry Smoothie Bowl', 'Thick blended acai, blueberries, and bananas topped with chia seeds.', 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=1200&q=80', 8, 0, 1, 'easy', array['Breakfast', 'Smoothie', 'Superfood'], '["Blend frozen berries, banana, and almond milk.", "Pour into bowl and arrange toppings."]'::jsonb),
      (recipe6_id, demo_user_id, 'Artisan Sourdough Avocado Toast', 'Toasted sourdough with smashed avocado, poached egg, and chili flakes.', 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=1200&q=80', 10, 5, 2, 'easy', array['Breakfast', 'Quick', 'Vegetarian'], '["Toast artisan bread slices.", "Mash avocado with lime and salt.", "Top with a soft poached egg."]'::jsonb),
      (recipe7_id, demo_user_id, 'Tokyo Shoyu Chashu Ramen', 'Springy noodles in rich dashi broth with tender pork and soft-boiled egg.', 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=1200&q=80', 20, 20, 2, 'hard', array['Japanese', 'Ramen', 'Comfort Food'], '["Heat broth with ginger and garlic.", "Boil ramen noodles for 90 seconds.", "Assemble with broth, pork, and egg."]'::jsonb),
      (recipe8_id, demo_user_id, 'Herb-Crusted Lemon Butter Salmon', 'Pan-seared Atlantic salmon fillet with dill butter and roasted asparagus.', 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=1200&q=80', 10, 15, 2, 'easy', array['Dinner', 'High-Protein', 'Keto'], '["Season salmon fillets.", "Sear in hot skillet with garlic herb butter.", "Finish with fresh lemon juice."]'::jsonb);

    -- 2. Insert Meal Plans for the Current Week
    insert into public.meal_plans (user_id, planned_date, meal_type, recipe_id, servings)
    values
      (demo_user_id, monday_date, 'breakfast', recipe4_id, 2),
      (demo_user_id, monday_date, 'lunch', recipe2_id, 2),
      (demo_user_id, monday_date, 'dinner', recipe1_id, 4),
      (demo_user_id, monday_date + 1, 'breakfast', recipe6_id, 2),
      (demo_user_id, monday_date + 1, 'lunch', recipe5_id, 1),
      (demo_user_id, monday_date + 1, 'dinner', recipe3_id, 4),
      (demo_user_id, monday_date + 2, 'breakfast', recipe5_id, 1),
      (demo_user_id, monday_date + 2, 'dinner', recipe7_id, 2),
      (demo_user_id, monday_date + 3, 'breakfast', recipe6_id, 2),
      (demo_user_id, monday_date + 3, 'dinner', recipe8_id, 2),
      (demo_user_id, monday_date + 4, 'dinner', recipe1_id, 4),
      (demo_user_id, monday_date + 5, 'breakfast', recipe4_id, 2),
      (demo_user_id, monday_date + 5, 'dinner', recipe7_id, 2),
      (demo_user_id, monday_date + 6, 'breakfast', recipe6_id, 2),
      (demo_user_id, monday_date + 6, 'dinner', recipe3_id, 4);

    -- 3. Insert Sample Shopping Items
    insert into public.shopping_items (user_id, name, amount, unit, category, checked, is_custom)
    values
      (demo_user_id, 'Baby Spinach', 150, 'g', 'Produce', true, false),
      (demo_user_id, 'Cherry Tomatoes', 250, 'g', 'Produce', true, false),
      (demo_user_id, 'Avocados', 3, 'whole', 'Produce', false, false),
      (demo_user_id, 'Heavy Cream', 200, 'ml', 'Dairy & Eggs', true, false),
      (demo_user_id, 'Chicken Breasts', 500, 'g', 'Meat & Seafood', false, false),
      (demo_user_id, 'Salmon Fillets', 2, 'fillets', 'Meat & Seafood', false, false),
      (demo_user_id, 'Penne Pasta', 500, 'g', 'Pantry & Grains', true, false),
      (demo_user_id, 'Artisan Sourdough Loaf', 1, 'loaf', 'Bakery', false, true);

  end if;
end $$;
