import { supabase } from '@/lib/supabase';
import { MealPlanWithRecipe, UpsertMealInput, MealType } from '@/types/database';

/**
 * Timezone-Safe Date Utilities:
 * Always operates on local calendar dates (Year, Month, Day)
 * to ensure that UTC offsets do not shift dates forward or backward.
 */

/**
 * Format local Date to "YYYY-MM-DD".
 */
export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parse "YYYY-MM-DD" into a local Date set to 12:00 PM (noon)
 * to eliminate any Daylight Savings Time (DST) edge-case shifts.
 */
export function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0);
}

/**
 * Get the Monday of the week for a given Date.
 */
export function getMondayOfWeek(d: Date): Date {
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0);
  const dayOfWeek = date.getDay(); // 0 is Sunday, 1 is Monday...
  // Calculate difference to Monday
  const diff = (dayOfWeek === 0 ? -6 : 1) - dayOfWeek;
  date.setDate(date.getDate() + diff);
  return date;
}

export interface DayInfo {
  dateStr: string; // YYYY-MM-DD
  dayShort: string; // "Mon", "Tue"...
  dayLabel: string; // "Monday", "Tuesday"...
  dayNumber: number; // 1..31
  isToday: boolean;
  fullDate: Date;
}

const SHORT_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const FULL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

/**
 * Generate a 7-day strip (Monday to Sunday) starting from the provided Monday.
 */
export function getWeekDays(startMonday: Date): DayInfo[] {
  const todayStr = formatLocalDate(new Date());
  const days: DayInfo[] = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date(
      startMonday.getFullYear(),
      startMonday.getMonth(),
      startMonday.getDate() + i,
      12,
      0,
      0
    );
    const dateStr = formatLocalDate(d);

    days.push({
      dateStr,
      dayShort: SHORT_DAYS[i],
      dayLabel: FULL_DAYS[i],
      dayNumber: d.getDate(),
      isToday: dateStr === todayStr,
      fullDate: d,
    });
  }

  return days;
}

/**
 * Format month header for week view (e.g., "November 2026" or "Nov - Dec 2026").
 */
export function formatWeekHeader(startMonday: Date): string {
  const endSunday = new Date(
    startMonday.getFullYear(),
    startMonday.getMonth(),
    startMonday.getDate() + 6,
    12,
    0,
    0
  );

  const startMonth = MONTH_NAMES[startMonday.getMonth()];
  const endMonth = MONTH_NAMES[endSunday.getMonth()];
  const startYear = startMonday.getFullYear();
  const endYear = endSunday.getFullYear();

  if (startYear !== endYear) {
    return `${startMonth.slice(0, 3)} ${startYear} - ${endMonth.slice(0, 3)} ${endYear}`;
  }

  if (startMonth !== endMonth) {
    return `${startMonth.slice(0, 3)} - ${endMonth.slice(0, 3)} ${startYear}`;
  }

  return `${startMonth} ${startYear}`;
}

// ==============================================================================
// SUPABASE DATABASE OPERATIONS
// ==============================================================================

/**
 * Fetch all planned meals for a date range (e.g., 7 days of a week),
 * joined with the corresponding recipe details.
 */
export async function getWeekPlan(
  startDateStr: string,
  endDateStr: string
): Promise<MealPlanWithRecipe[]> {
  const { data, error } = await supabase
    .from('meal_plans')
    .select(`
      *,
      recipes (*)
    `)
    .gte('planned_date', startDateStr)
    .lte('planned_date', endDateStr)
    .order('planned_date', { ascending: true });

  if (error) {
    console.error('[mealPlan] Error fetching week plan:', error.message);
    throw new Error(error.message);
  }

  return (data || []) as MealPlanWithRecipe[];
}

/**
 * Assign or replace a recipe for a specific day and meal slot.
 * Uses upsert on conflict (user_id, planned_date, meal_type).
 */
export async function upsertMeal(input: UpsertMealInput): Promise<MealPlanWithRecipe> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData?.user) {
    throw new Error('You must be signed in to plan meals.');
  }

  const userId = authData.user.id;

  const payload = {
    user_id: userId,
    planned_date: input.planned_date,
    meal_type: input.meal_type,
    recipe_id: input.recipe_id,
    servings: input.servings ?? 2,
  };

  const { data, error } = await supabase
    .from('meal_plans')
    .upsert(payload, {
      onConflict: 'user_id,planned_date,meal_type',
    })
    .select(`
      *,
      recipes (*)
    `)
    .single();

  if (error || !data) {
    console.error('[mealPlan] Error upserting meal plan:', error?.message);
    throw new Error(error?.message || 'Failed to update meal plan.');
  }

  return data as MealPlanWithRecipe;
}

/**
 * Update servings count for an existing meal plan.
 */
export async function updateMealServings(
  mealPlanId: string,
  servings: number
): Promise<void> {
  const { error } = await supabase
    .from('meal_plans')
    .update({ servings })
    .eq('id', mealPlanId);

  if (error) {
    console.error('[mealPlan] Error updating meal servings:', error.message);
    throw new Error(error.message);
  }
}

/**
 * Remove a meal plan by ID.
 */
export async function removeMeal(mealPlanId: string): Promise<void> {
  const { error } = await supabase
    .from('meal_plans')
    .delete()
    .eq('id', mealPlanId);

  if (error) {
    console.error('[mealPlan] Error removing meal plan:', error.message);
    throw new Error(error.message);
  }
}

/**
 * Remove a meal plan by slot (date and meal type).
 */
export async function removeMealBySlot(
  dateStr: string,
  mealType: MealType
): Promise<void> {
  const { error } = await supabase
    .from('meal_plans')
    .delete()
    .eq('planned_date', dateStr)
    .eq('meal_type', mealType);

  if (error) {
    console.error('[mealPlan] Error removing meal by slot:', error.message);
    throw new Error(error.message);
  }
}
