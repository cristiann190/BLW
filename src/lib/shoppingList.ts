import type { DayKey, MealSlot, Recipe, ShoppingItem, WeeklyMenu } from '../types';
import { AISLE_ORDER, DAY_LABELS, DAY_ORDER } from './constants';

function normalizeKey(name: string, unit: string): string {
  return `${name.trim().toLowerCase()}__${unit.trim().toLowerCase()}`;
}

export function formatAmount(amount: number | null, unit: string): string {
  if (amount === null) return unit;
  const rounded = Math.round(amount * 100) / 100;
  const display =
    rounded === 0.25
      ? '¼'
      : rounded === 0.5
        ? '½'
        : rounded === 0.75
          ? '¾'
          : String(rounded).replace('.', ',');
  if (unit === 'g' || unit === 'ml') {
    return `${display} ${unit}`;
  }
  return `${display} ${unit}`;
}

function addRecipeIngredients(
  map: Map<string, ShoppingItem>,
  recipe: Recipe,
  multiplier: number,
  dayLabel: string
) {
  for (const ing of recipe.ingredients) {
    const key = normalizeKey(ing.name, ing.unit);
    const existing = map.get(key);
    const scaled = ing.amount === null ? null : ing.amount * multiplier;
    if (existing) {
      if (existing.totalAmount !== null && scaled !== null) {
        existing.totalAmount += scaled;
      }
      if (ing.note && !existing.notes.includes(ing.note)) {
        existing.notes.push(ing.note);
      }
      existing.sources.push({
        recipeTitle: recipe.shortTitle ?? recipe.title,
        amount: scaled,
        unit: ing.unit,
        dayLabel,
      });
    } else {
      map.set(key, {
        key,
        name: ing.name,
        totalAmount: scaled,
        unit: ing.unit,
        aisle: ing.aisle,
        pantry: Boolean(ing.pantry),
        notes: ing.note ? [ing.note] : [],
        sources: [
          {
            recipeTitle: recipe.shortTitle ?? recipe.title,
            amount: scaled,
            unit: ing.unit,
            dayLabel,
          },
        ],
      });
    }
  }
}

export function buildShoppingList(menu: WeeklyMenu, recipes: Recipe[]): {
  freshItems: ShoppingItem[];
  pantryItems: ShoppingItem[];
  byAisle: Record<string, ShoppingItem[]>;
} {
  const recipeMap = new Map(recipes.map((r) => [r.id, r]));
  const itemsMap = new Map<string, ShoppingItem>();

  const processSlot = (slot: MealSlot, dayKey: DayKey) => {
    if (slot.daycare) return;
    const dayLabel = DAY_LABELS[dayKey];

    // Primary recipe: skip batchPart === 'B' (already counted on cook day 'A') and skip freezer meals
    if (!slot.fromFreezer && slot.recipeId && slot.batchPart !== 'B') {
      const recipe = recipeMap.get(slot.recipeId);
      if (recipe) {
        const multiplier = slot.batchPart === 'A' ? (slot.batchMultiplier ?? 1) : 1;
        const label =
          slot.batchPart === 'A'
            ? multiplier > 1
              ? `${dayLabel} (Lote ${slot.batchGroup} + congelar ×${multiplier})`
              : `${dayLabel} (Lote ${slot.batchGroup})`
            : dayLabel;
        addRecipeIngredients(itemsMap, recipe, multiplier, label);
      }
    }

    // Side dishes are served fresh per meal
    for (const sideId of slot.sideIds) {
      const side = recipeMap.get(sideId);
      if (side) {
        addRecipeIngredients(itemsMap, side, 1, dayLabel);
      }
    }
  };

  for (const dayKey of DAY_ORDER) {
    const plan = menu.days[dayKey];
    processSlot(plan.breakfast, dayKey);
    processSlot(plan.lunch, dayKey);
    processSlot(plan.snack, dayKey);
    processSlot(plan.dinner, dayKey);
  }

  const allItems = Array.from(itemsMap.values()).sort((a, b) => {
    const aisleDiff = AISLE_ORDER.indexOf(a.aisle) - AISLE_ORDER.indexOf(b.aisle);
    if (aisleDiff !== 0) return aisleDiff;
    return a.name.localeCompare(b.name, 'es');
  });

  const freshItems = allItems.filter((i) => !i.pantry);
  const pantryItems = allItems.filter((i) => i.pantry);

  const byAisle: Record<string, ShoppingItem[]> = {};
  for (const item of freshItems) {
    if (!byAisle[item.aisle]) byAisle[item.aisle] = [];
    byAisle[item.aisle].push(item);
  }

  return { freshItems, pantryItems, byAisle };
}

export function formatShoppingListText(
  menu: WeeklyMenu,
  byAisle: Record<string, ShoppingItem[]>,
  aisleLabels: Record<string, string>,
  manualItems: string[] = []
): string {
  const lines: string[] = [`🛒 Lista de compra BLW — ${menu.title}`];
  for (const aisle of AISLE_ORDER) {
    const items = byAisle[aisle];
    if (!items || items.length === 0) continue;
    lines.push('', `• ${aisleLabels[aisle] ?? aisle}`);
    for (const item of items) {
      const qty = formatAmount(item.totalAmount, item.unit);
      lines.push(`  [ ] ${item.name} (${qty})`);
    }
  }
  if (manualItems.length > 0) {
    lines.push('', '• Añadidos manuales');
    for (const m of manualItems) {
      lines.push(`  [ ] ${m}`);
    }
  }
  return lines.join('\n');
}
