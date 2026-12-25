import type {
  AgeStage,
  AllergenId,
  DayKey,
  DayPlan,
  MealSlot,
  Recipe,
  WeeklyMenu,
} from '../types';
import { BATCH_PAIRS, DAY_ORDER, WEEKDAY_KEYS } from './constants';

export interface GenerateMenuOptions {
  recipes: Recipe[];
  stage: AgeStage;
  dairyFree: boolean;
  toleratedAllergens: AllergenId[];
  weekId?: string;
  startDate?: string;
  title?: string;
  /** Optional recipe IDs from the previous week to prefer avoiding repeats */
  previousRecipeIds?: string[];
  /** Whether Saturday dinner defaults to freezer stash instead of express cooking */
  saturdayFromFreezer?: boolean;
  /** Custom PRNG seed for reproducible generation */
  seed?: number;
}

function createRng(seed?: number): () => number {
  let s = seed ?? Date.now() + Math.floor(Math.random() * 100000);
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getIsoWeekInfo(date = new Date()): { weekId: string; startDate: string; title: string } {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  const monday = new Date(d);
  monday.setUTCDate(d.getUTCDate() - dayNum + 1);
  const yearStart = new Date(Date.UTC(monday.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((monday.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  const weekId = `${monday.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  const startDate = monday.toISOString().slice(0, 10);
  const formatted = monday.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  return {
    weekId,
    startDate,
    title: `Semana ${weekNo} · Desde ${formatted}`,
  };
}

export function isRecipeAllowed(
  recipe: Recipe,
  dairyFree: boolean,
  toleratedAllergens: AllergenId[],
  allowIntroRecipes = false
): boolean {
  if (dairyFree && !recipe.dairyFree) return false;
  if (!allowIntroRecipes && recipe.allergenIntroFor && !toleratedAllergens.includes(recipe.allergenIntroFor)) {
    return false;
  }
  return recipe.allergens.every((a) => toleratedAllergens.includes(a));
}

function pickUnique(
  pool: Recipe[],
  count: number,
  rng: () => number,
  previousIds: Set<string> = new Set()
): Recipe[] {
  if (pool.length === 0) return [];
  const fresh = shuffle(pool.filter((r) => !previousIds.has(r.id)), rng);
  const repeated = shuffle(pool.filter((r) => previousIds.has(r.id)), rng);
  const ordered = [...fresh, ...repeated];
  const result: Recipe[] = [];
  for (let i = 0; i < count; i++) {
    let candidate = ordered[i % ordered.length];
    if (result.length > 0 && pool.length > 1 && candidate.id === result[result.length - 1].id) {
      candidate = ordered[(i + 1) % ordered.length];
    }
    result.push(candidate);
  }
  return result;
}

function pickSideForMeal(
  sides: Recipe[],
  preferredTypes: Array<'fruta' | 'verdura' | 'cereal' | 'grasa'>,
  requireVitC: boolean,
  rng: () => number,
  usedRecently: string[]
): string[] {
  let candidates = sides.filter((s) => s.sideType && preferredTypes.includes(s.sideType));
  if (requireVitC) {
    const vitCCandidates = candidates.filter((s) => s.vitC);
    if (vitCCandidates.length > 0) candidates = vitCCandidates;
  }
  if (candidates.length === 0) return [];
  const nonRecent = candidates.filter((s) => !usedRecently.slice(-2).includes(s.id));
  const pool = shuffle(nonRecent.length > 0 ? nonRecent : candidates, rng);
  const chosen = pool[0];
  usedRecently.push(chosen.id);
  return [chosen.id];
}

function inferProteinFamily(recipe: Recipe): 'fish' | 'meat' | 'veg' {
  if (recipe.allergens.includes('pescado') || recipe.allergens.includes('moluscos')) return 'fish';
  const ingText = recipe.ingredients.map((i) => i.name.toLowerCase()).join(' ');
  if (
    ingText.includes('pollo') ||
    ingText.includes('pavo') ||
    ingText.includes('ternera') ||
    ingText.includes('cerdo')
  ) {
    return 'meat';
  }
  return 'veg';
}

function pickBalancedBatchDinners(
  pool: Recipe[],
  rng: () => number,
  previousIds: Set<string>
): Recipe[] {
  const ordered = (items: Recipe[]) => [
    ...shuffle(items.filter((r) => !previousIds.has(r.id)), rng),
    ...shuffle(items.filter((r) => previousIds.has(r.id)), rng),
  ];

  const fish = ordered(pool.filter((r) => inferProteinFamily(r) === 'fish'));
  const meat = ordered(pool.filter((r) => inferProteinFamily(r) === 'meat'));
  const veg = ordered(pool.filter((r) => inferProteinFamily(r) === 'veg'));

  const picked: Recipe[] = [];
  if (fish.length > 0) picked.push(fish[0]);
  if (meat.length > 0) picked.push(meat[0]);
  if (veg.length > 0) picked.push(veg[0]);

  const fallback = ordered(pool);
  for (const cand of fallback) {
    if (picked.length >= 3) break;
    if (!picked.some((p) => p.id === cand.id)) picked.push(cand);
  }
  return shuffle(picked, rng).slice(0, 3);
}

export function generateWeeklyMenu(options: GenerateMenuOptions): WeeklyMenu {
  const {
    recipes,
    stage,
    dairyFree,
    toleratedAllergens,
    previousRecipeIds = [],
    saturdayFromFreezer = false,
    seed,
  } = options;

  const rng = createRng(seed);
  const prevSet = new Set(previousRecipeIds);
  const weekInfo = getIsoWeekInfo();

  const allowed = (category: Recipe['category']) =>
    recipes.filter(
      (r) =>
        r.category === category &&
        isRecipeAllowed(r, dairyFree, toleratedAllergens, false)
    );

  const breakfasts = allowed('breakfast');
  const snacks = allowed('snack');
  const lunches = allowed('lunch');
  const allDinners = allowed('dinner');
  const cleanBatchDinners = allDinners.filter((r) => r.cleanliness === 'clean' && r.batchFriendly);
  const expressDinners = allDinners.filter((r) => r.cleanliness === 'clean' && r.express);
  const sides = allowed('side');

  const chosenBreakfasts = pickUnique(breakfasts, 7, rng, prevSet);
  const chosenSnacks = pickUnique(snacks, 7, rng, prevSet);
  const chosenLunches = pickUnique(lunches, 2, rng, prevSet);

  // 3 distinct batch dinners for L+X, M+J, V+D balanced across fish, meat & veg/legumes
  const batchPool =
    cleanBatchDinners.length >= 3
      ? cleanBatchDinners
      : allDinners.filter((r) => r.cleanliness === 'clean');
  const chosenBatches = pickBalancedBatchDinners(batchPool, rng, prevSet);

  // Saturday dinner: express clean dinner not already picked in batch
  const satPool = expressDinners.filter((r) => !chosenBatches.some((b) => b.id === r.id));
  const chosenSatDinner =
    (satPool.length > 0 ? shuffle(satPool, rng)[0] : null) ??
    shuffle(allDinners.filter((r) => r.cleanliness === 'clean'), rng)[0] ??
    chosenBatches[0] ??
    null;

  const recentFruits: string[] = [];
  const recentVeggies: string[] = [];

  const days = {} as Record<DayKey, DayPlan>;

  DAY_ORDER.forEach((day, idx) => {
    const breakfastRecipe = chosenBreakfasts[idx] ?? null;
    const snackRecipe = chosenSnacks[idx] ?? null;
    const isWeekday = WEEKDAY_KEYS.includes(day);

    const breakfast: MealSlot = {
      recipeId: breakfastRecipe?.id ?? null,
      sideIds: pickSideForMeal(
        sides,
        ['fruta'],
        Boolean(breakfastRecipe?.ironRich),
        rng,
        recentFruits
      ),
    };

    const snack: MealSlot = {
      recipeId: snackRecipe?.id ?? null,
      sideIds: [],
    };

    let lunch: MealSlot;
    if (isWeekday) {
      lunch = {
        recipeId: null,
        sideIds: [],
        daycare: true,
        note: 'Guardería',
      };
    } else {
      const lunchRecipe = chosenLunches[day === 'sabado' ? 0 : 1] ?? null;
      lunch = {
        recipeId: lunchRecipe?.id ?? null,
        sideIds: pickSideForMeal(
          sides,
          ['fruta'],
          Boolean(lunchRecipe?.ironRich),
          rng,
          recentFruits
        ),
      };
    }

    let dinner: MealSlot;
    const batchDef = BATCH_PAIRS.find((b) => b.cookDay === day || b.repeatDay === day);
    if (batchDef) {
      const batchIdx = Number(batchDef.group) - 1;
      const batchRecipe = chosenBatches[batchIdx] ?? chosenBatches[0] ?? null;
      const isCookDay = batchDef.cookDay === day;
      dinner = {
        recipeId: batchRecipe?.id ?? null,
        sideIds: pickSideForMeal(
          sides,
          ['verdura', 'grasa'],
          Boolean(batchRecipe?.ironRich),
          rng,
          recentVeggies
        ),
        batchGroup: batchDef.group,
        batchPart: isCookDay ? 'A' : 'B',
        batchMultiplier: isCookDay ? 1 : undefined,
        note: isCookDay ? `Cocinar Lote ${batchDef.group}A` : `Recalentar Lote ${batchDef.group}B`,
      };
    } else if (saturdayFromFreezer) {
      dinner = {
        recipeId: null,
        sideIds: pickSideForMeal(sides, ['verdura'], false, rng, recentVeggies),
        fromFreezer: true,
        freezerLabel: 'Ración de cena congelada',
        note: 'Tirar de congelador',
      };
    } else {
      dinner = {
        recipeId: chosenSatDinner?.id ?? null,
        sideIds: pickSideForMeal(
          sides,
          ['cereal', 'verdura'],
          Boolean(chosenSatDinner?.ironRich),
          rng,
          recentVeggies
        ),
        note: chosenSatDinner?.express ? 'Cena exprés' : undefined,
      };
    }

    days[day] = { breakfast, lunch, snack, dinner };
  });

  return {
    weekId: options.weekId ?? weekInfo.weekId,
    title: options.title ?? weekInfo.title,
    startDate: options.startDate ?? weekInfo.startDate,
    stage,
    dairyFree,
    toleratedAllergens,
    days,
    generatedBy: 'web',
    notes: 'Menú generado con cenas limpias, lotes alternos (L+X, M+J, V+D) y comidas L-V omitidas por guardería.',
  };
}
