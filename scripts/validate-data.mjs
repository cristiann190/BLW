import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const RECIPES_PATH = path.join(ROOT, 'public', 'data', 'recipes.json');
const CURRENT_MENU_PATH = path.join(ROOT, 'public', 'data', 'current-menu.json');
const MENUS_INDEX_PATH = path.join(ROOT, 'public', 'data', 'menus', 'index.json');

const DAYS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
const WEEKDAYS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'];
const FORBIDDEN_INGREDIENTS = ['miel', 'azúcar', 'azucar', 'sal añadida', 'sal fina', 'sal gorda', 'edulcorante'];

const errors = [];
const warnings = [];

function fail(msg) {
  errors.push(msg);
}

function warn(msg) {
  warnings.push(msg);
}

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    fail(`No se pudo leer ${path.relative(ROOT, filePath)}: ${err.message}`);
    return null;
  }
}

const recipesData = readJson(RECIPES_PATH);
if (!recipesData || !Array.isArray(recipesData.recipes)) {
  fail('recipes.json no contiene un array válido de recetas.');
}

const recipeMap = new Map();
if (recipesData?.recipes) {
  for (const r of recipesData.recipes) {
    if (!r.id || !r.title || !r.category) {
      fail(`Receta con campos obligatorios ausentes: ${JSON.stringify(r.id ?? r.title)}`);
      continue;
    }
    if (recipeMap.has(r.id)) {
      fail(`ID de receta duplicado: ${r.id}`);
    }
    recipeMap.set(r.id, r);

    for (const ing of r.ingredients ?? []) {
      const lowerName = (ing.name ?? '').toLowerCase().trim();
      for (const forbidden of FORBIDDEN_INGREDIENTS) {
        if (lowerName === forbidden || lowerName.includes(`${forbidden} `)) {
          fail(`Ingrediente prohibido (<12m) "${ing.name}" en receta ${r.id}`);
        }
      }
      if (!ing.aisle) {
        warn(`Ingrediente "${ing.name}" sin pasillo (aisle) en ${r.id}`);
      }
    }

    if (!r.cutsByStage || !r.cutsByStage['6-8m'] || !r.cutsByStage['9-11m'] || !r.cutsByStage['12m+']) {
      fail(`Receta ${r.id} no define cutsByStage completo (6-8m, 9-11m, 12m+).`);
    }
  }
}

function validateMenu(menu, label) {
  if (!menu || !menu.days) {
    fail(`${label}: estructura de menú inválida.`);
    return;
  }
  for (const day of DAYS) {
    const plan = menu.days[day];
    if (!plan) {
      fail(`${label}: falta el día "${day}".`);
      continue;
    }

    if (WEEKDAYS.includes(day) && !plan.lunch?.daycare) {
      warn(`${label}: ${day} comida no está marcada como guardería.`);
    }

    for (const mealType of ['breakfast', 'lunch', 'snack', 'dinner']) {
      const slot = plan[mealType];
      if (!slot) {
        fail(`${label}: falta ${day}.${mealType}.`);
        continue;
      }
      if (slot.recipeId && !recipeMap.has(slot.recipeId)) {
        fail(`${label}: ${day}.${mealType} referencia recipeId inexistente "${slot.recipeId}".`);
      }
      if (slot.recipeId) {
        const recipe = recipeMap.get(slot.recipeId);
        if (menu.dairyFree && recipe && !recipe.dairyFree) {
          fail(`${label}: ${day}.${mealType} usa receta con lácteos (${recipe.id}) en menú sin lácteos.`);
        }
        if (
          mealType === 'dinner' &&
          WEEKDAYS.includes(day) &&
          recipe &&
          recipe.cleanliness !== 'clean'
        ) {
          warn(`${label}: ${day}.dinner (${recipe.id}) no es una cena "clean" (${recipe.cleanliness}).`);
        }
      }
      for (const sideId of slot.sideIds ?? []) {
        if (!recipeMap.has(sideId)) {
          fail(`${label}: ${day}.${mealType} referencia sideId inexistente "${sideId}".`);
        }
      }
    }
  }
}

const currentMenu = readJson(CURRENT_MENU_PATH);
if (currentMenu) {
  validateMenu(currentMenu, 'public/data/current-menu.json');
}

const indexData = readJson(MENUS_INDEX_PATH);
if (Array.isArray(indexData)) {
  for (const entry of indexData) {
    const menuPath = path.join(ROOT, 'public', 'data', 'menus', entry.file);
    const archived = readJson(menuPath);
    if (archived) {
      validateMenu(archived, `public/data/menus/${entry.file}`);
    }
  }
} else if (indexData !== null) {
  fail('public/data/menus/index.json debe ser un array.');
}

if (warnings.length > 0) {
  console.log('\n⚠️  Advertencias:');
  for (const w of warnings) console.log(`  - ${w}`);
}

if (errors.length > 0) {
  console.error('\n❌ Validación fallida:');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(
  `✅ Validación correcta: ${recipeMap.size} recetas y menús verificados sin errores.`
);
