import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const RECIPES_PATH = path.join(ROOT, 'public', 'data', 'recipes.json');
const CURRENT_MENU_PATH = path.join(ROOT, 'public', 'data', 'current-menu.json');
const MENUS_DIR = path.join(ROOT, 'public', 'data', 'menus');
const MENUS_INDEX_PATH = path.join(MENUS_DIR, 'index.json');

const DAYS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
const WEEKDAYS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'];
const BATCH_PAIRS = [
  { group: '1', cookDay: 'lunes', repeatDay: 'miercoles' },
  { group: '2', cookDay: 'martes', repeatDay: 'jueves' },
  { group: '3', cookDay: 'viernes', repeatDay: 'domingo' },
];

function getIsoWeekInfo(date = new Date()) {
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
  return { weekId, startDate, title: `Semana ${weekNo} · Desde ${formatted}` };
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        args[key] = true;
      } else {
        args[key] = next;
        i++;
      }
    }
  }
  return args;
}

function createRng(seed) {
  let s = Number(seed) || Date.now();
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function shuffle(arr, rng) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickUnique(pool, count, rng, prevSet) {
  const fresh = shuffle(pool.filter((r) => !prevSet.has(r.id)), rng);
  const repeated = shuffle(pool.filter((r) => prevSet.has(r.id)), rng);
  const ordered = [...fresh, ...repeated];
  const out = [];
  for (let i = 0; i < count; i++) {
    let pick = ordered[i % ordered.length];
    if (out.length > 0 && pool.length > 1 && pick.id === out[out.length - 1].id) {
      pick = ordered[(i + 1) % ordered.length];
    }
    out.push(pick);
  }
  return out;
}

function pickSide(sides, preferredTypes, requireVitC, rng, recent) {
  let candidates = sides.filter((s) => preferredTypes.includes(s.sideType));
  if (requireVitC) {
    const vitC = candidates.filter((s) => s.vitC);
    if (vitC.length > 0) candidates = vitC;
  }
  if (candidates.length === 0) return [];
  const filtered = candidates.filter((s) => !recent.slice(-2).includes(s.id));
  const chosen = shuffle(filtered.length > 0 ? filtered : candidates, rng)[0];
  recent.push(chosen.id);
  return [chosen.id];
}

const args = parseArgs(process.argv.slice(2));
const recipesData = JSON.parse(fs.readFileSync(RECIPES_PATH, 'utf8'));
const recipes = recipesData.recipes;

const prevMenu = fs.existsSync(CURRENT_MENU_PATH)
  ? JSON.parse(fs.readFileSync(CURRENT_MENU_PATH, 'utf8'))
  : null;

const stage = args.stage || prevMenu?.stage || '9-11m';
const dairyFree = args['dairy-free'] !== 'false';
const toleratedAllergens = args.allergens
  ? String(args.allergens).split(',').map((s) => s.trim()).filter(Boolean)
  : prevMenu?.toleratedAllergens ?? ['huevo', 'gluten', 'sesamo', 'pescado', 'soja', 'frutos_secos', 'moluscos'];

const prevIds = new Set();
if (prevMenu?.days) {
  for (const day of DAYS) {
    for (const slot of Object.values(prevMenu.days[day])) {
      if (slot?.recipeId) prevIds.add(slot.recipeId);
    }
  }
}

const rng = createRng(args.seed);
const allowed = (cat) =>
  recipes.filter(
    (r) =>
      r.category === cat &&
      (!dairyFree || r.dairyFree) &&
      (!r.allergenIntroFor || toleratedAllergens.includes(r.allergenIntroFor)) &&
      r.allergens.every((a) => toleratedAllergens.includes(a))
  );

const breakfasts = pickUnique(allowed('breakfast'), 7, rng, prevIds);
const snacks = pickUnique(allowed('snack'), 7, rng, prevIds);
const lunches = pickUnique(allowed('lunch'), 2, rng, prevIds);
function inferProteinFamily(recipe) {
  if (recipe.allergens?.includes('pescado') || recipe.allergens?.includes('moluscos')) return 'fish';
  const ingText = (recipe.ingredients ?? []).map((i) => i.name.toLowerCase()).join(' ');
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

function pickBalancedBatchDinners(pool, rng, prevSet) {
  const ordered = (items) => [
    ...shuffle(items.filter((r) => !prevSet.has(r.id)), rng),
    ...shuffle(items.filter((r) => prevSet.has(r.id)), rng),
  ];
  const fish = ordered(pool.filter((r) => inferProteinFamily(r) === 'fish'));
  const meat = ordered(pool.filter((r) => inferProteinFamily(r) === 'meat'));
  const veg = ordered(pool.filter((r) => inferProteinFamily(r) === 'veg'));
  const picked = [];
  if (fish.length > 0) picked.push(fish[0]);
  if (meat.length > 0) picked.push(meat[0]);
  if (veg.length > 0) picked.push(veg[0]);
  for (const cand of ordered(pool)) {
    if (picked.length >= 3) break;
    if (!picked.some((p) => p.id === cand.id)) picked.push(cand);
  }
  return shuffle(picked, rng).slice(0, 3);
}

const dinnerPool = allowed('dinner').filter((r) => r.cleanliness === 'clean');
const batchDinners = pickBalancedBatchDinners(
  dinnerPool.filter((r) => r.batchFriendly).length >= 3
    ? dinnerPool.filter((r) => r.batchFriendly)
    : dinnerPool,
  rng,
  prevIds
);
const satPool = dinnerPool.filter((r) => r.express && !batchDinners.some((b) => b.id === r.id));
const satDinner = shuffle(satPool.length > 0 ? satPool : dinnerPool, rng)[0];
const sides = allowed('side');

const recentFruits = [];
const recentVeggies = [];
const days = {};

DAYS.forEach((day, idx) => {
  const b = breakfasts[idx];
  const s = snacks[idx];
  const isWeekday = WEEKDAYS.includes(day);
  const batchDef = BATCH_PAIRS.find((p) => p.cookDay === day || p.repeatDay === day);

  let dinner;
  if (batchDef) {
    const recipe = batchDinners[Number(batchDef.group) - 1];
    const isCook = batchDef.cookDay === day;
    dinner = {
      recipeId: recipe.id,
      sideIds: pickSide(sides, ['verdura', 'grasa'], Boolean(recipe.ironRich), rng, recentVeggies),
      batchGroup: batchDef.group,
      batchPart: isCook ? 'A' : 'B',
      ...(isCook ? { batchMultiplier: 1 } : {}),
      note: isCook ? `Cocinar Lote ${batchDef.group}A` : `Recalentar Lote ${batchDef.group}B`,
    };
  } else if (args['saturday-freezer']) {
    dinner = {
      recipeId: null,
      sideIds: pickSide(sides, ['verdura'], false, rng, recentVeggies),
      fromFreezer: true,
      freezerLabel: 'Ración de cena congelada',
      note: 'Tirar de congelador',
    };
  } else {
    dinner = {
      recipeId: satDinner.id,
      sideIds: pickSide(sides, ['cereal', 'verdura'], Boolean(satDinner.ironRich), rng, recentVeggies),
      note: 'Cena exprés',
    };
  }

  days[day] = {
    breakfast: {
      recipeId: b.id,
      sideIds: pickSide(sides, ['fruta'], Boolean(b.ironRich), rng, recentFruits),
    },
    lunch: isWeekday
      ? { recipeId: null, sideIds: [], daycare: true, note: 'Guardería' }
      : {
          recipeId: lunches[day === 'sabado' ? 0 : 1].id,
          sideIds: pickSide(
            sides,
            ['fruta'],
            Boolean(lunches[day === 'sabado' ? 0 : 1].ironRich),
            rng,
            recentFruits
          ),
        },
    snack: { recipeId: s.id, sideIds: [] },
    dinner,
  };
});

const weekInfo = getIsoWeekInfo(args.date ? new Date(args.date) : new Date());
const menu = {
  weekId: args.week || weekInfo.weekId,
  title: args.title || weekInfo.title,
  startDate: weekInfo.startDate,
  stage,
  dairyFree,
  toleratedAllergens,
  days,
  generatedBy: 'agent',
  notes: 'Generado automáticamente respetando cenas limpias, lotes alternos y sin comidas L-V (guardería).',
};

fs.mkdirSync(MENUS_DIR, { recursive: true });
const archivedFile = `${menu.weekId}.json`;
fs.writeFileSync(CURRENT_MENU_PATH, JSON.stringify(menu, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(MENUS_DIR, archivedFile), JSON.stringify(menu, null, 2) + '\n', 'utf8');

const index = fs.existsSync(MENUS_INDEX_PATH)
  ? JSON.parse(fs.readFileSync(MENUS_INDEX_PATH, 'utf8'))
  : [];
const filtered = index.filter((e) => e.weekId !== menu.weekId);
filtered.unshift({
  weekId: menu.weekId,
  title: menu.title,
  startDate: menu.startDate,
  file: archivedFile,
});
fs.writeFileSync(MENUS_INDEX_PATH, JSON.stringify(filtered, null, 2) + '\n', 'utf8');

console.log(`✅ Menú generado: ${menu.weekId} (${menu.title})`);
