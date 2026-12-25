export type AgeStage = '6-8m' | '9-11m' | '12m+';

export type MealCategory = 'breakfast' | 'snack' | 'lunch' | 'dinner' | 'side';

export type Cleanliness = 'clean' | 'medium' | 'messy';

export type DayKey =
  | 'lunes'
  | 'martes'
  | 'miercoles'
  | 'jueves'
  | 'viernes'
  | 'sabado'
  | 'domingo';

export type AllergenId =
  | 'huevo'
  | 'gluten'
  | 'sesamo'
  | 'pescado'
  | 'soja'
  | 'moluscos'
  | 'frutos_secos'
  | 'apio'
  | 'lacteos';

export type ShoppingAisle =
  | 'fruteria'
  | 'carniceria_pescaderia'
  | 'despensa'
  | 'panaderia_cereales'
  | 'refrigerados'
  | 'especias_basicos';

export interface Ingredient {
  /** Normalized canonical name used to aggregate quantities across recipes */
  name: string;
  /** Numeric quantity per base recipe portion (null for "al gusto" / "una pizca") */
  amount: number | null;
  /** Normalized unit (e.g., "g", "ml", "ud", "cda", "cdta", "rebanada", "hoja", "pizca") */
  unit: string;
  aisle: ShoppingAisle;
  /** Pantry staple / spice shown in a collapsible "Check at home" section */
  pantry?: boolean;
  /** Optional clarification (e.g., "muy maduro", "sin sal", "pelado") */
  note?: string;
}

export interface Recipe {
  id: string;
  title: string;
  shortTitle?: string;
  category: MealCategory;
  /** For side dishes, distinguishes fruit vs vegetable/carb garnish */
  sideType?: 'fruta' | 'verdura' | 'cereal' | 'grasa';
  cleanliness: Cleanliness;
  batchFriendly: boolean;
  freezable: boolean;
  dairyFree: boolean;
  express?: boolean;
  allergens: AllergenId[];
  ironRich?: boolean;
  vitC?: boolean;
  prepMinutes: number;
  /** True when the recipe is meant specifically for 3-day allergen introductions */
  allergenIntroFor?: AllergenId;
  ingredients: Ingredient[];
  steps: string[];
  cutsByStage: Record<AgeStage, string>;
  safetyNotes?: string[];
}

export interface MealSlot {
  /** Primary recipe ID (or null when using freezer / daycare) */
  recipeId: string | null;
  /** Optional side dishes / fruit garnishes (for Iron + Vit C synergy & veggies) */
  sideIds: string[];
  /** Batch group label for alternate-day dinners (e.g. "1", "2", "3") */
  batchGroup?: string;
  /** A = cook day, B = reheat/second serving day */
  batchPart?: 'A' | 'B';
  /** Multiplier for batch cooking (1 = standard 2-night batch, 1.5 = +1 extra to freeze, 2 = double to freeze) */
  batchMultiplier?: 1 | 1.5 | 2;
  /** True when weekday lunch is at daycare */
  daycare?: boolean;
  /** True when meal comes from freezer stash (does not add ingredients to shopping list) */
  fromFreezer?: boolean;
  /** Label of the frozen dish when fromFreezer is true */
  freezerLabel?: string;
  /** Optional note (e.g., "Alérgeno Día 1", "Tirar de congelador") */
  note?: string;
}

export interface DayPlan {
  breakfast: MealSlot;
  lunch: MealSlot;
  snack: MealSlot;
  dinner: MealSlot;
}

export interface WeeklyMenu {
  weekId: string;
  title: string;
  startDate: string;
  stage: AgeStage;
  dairyFree: boolean;
  toleratedAllergens: AllergenId[];
  days: Record<DayKey, DayPlan>;
  generatedBy?: 'seed' | 'agent' | 'web' | 'imported';
  notes?: string;
}

export interface MenuIndexEntry {
  weekId: string;
  title: string;
  startDate: string;
  file: string;
}

export interface RecipesFile {
  version: number;
  updatedAt: string;
  guidelines: {
    prohibitedUnder12m: string[];
    goldenRuleTexture: string;
    allergenProtocol: string[];
    ironVitCSynergy: string;
    safeSpices: {
      savory: string[];
      sweet: string[];
    };
    gripTricks: Array<{ food: string; trick: string }>;
    expressBoniato: string;
  };
  recipes: Recipe[];
}

export interface ShoppingItem {
  key: string;
  name: string;
  totalAmount: number | null;
  unit: string;
  aisle: ShoppingAisle;
  pantry: boolean;
  notes: string[];
  sources: Array<{ recipeTitle: string; amount: number | null; unit: string; dayLabel?: string }>;
}

export interface ManualShoppingItem {
  id: string;
  name: string;
  checked: boolean;
}
