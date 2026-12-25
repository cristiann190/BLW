import { useMemo, useState } from 'react';
import { Search, Sparkles, Snowflake, Clock, BookOpen, ShieldAlert } from 'lucide-react';
import type { AgeStage, MealCategory, Recipe, RecipesFile, WeeklyMenu } from '../types';
import { ALLERGEN_LABELS, DAY_ORDER, STAGE_LABELS } from '../lib/constants';

interface RecipesViewProps {
  recipesData: RecipesFile;
  menu: WeeklyMenu;
  stage: AgeStage;
  onSelectRecipe: (recipe: Recipe) => void;
}

type FilterKey =
  | 'all'
  | 'in_menu'
  | 'clean_dinner'
  | 'freezable'
  | MealCategory;

const FILTER_OPTIONS: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: 'Todas' },
  { key: 'in_menu', label: 'En este menú' },
  { key: 'dinner', label: 'Cenas' },
  { key: 'clean_dinner', label: 'Cenas limpias' },
  { key: 'breakfast', label: 'Desayunos' },
  { key: 'snack', label: 'Meriendas' },
  { key: 'lunch', label: 'Comidas' },
  { key: 'freezable', label: 'Congelables' },
];

export function RecipesView({ recipesData, menu, stage, onSelectRecipe }: RecipesViewProps) {
  const [subTab, setSubTab] = useState<'catalog' | 'guide'>('catalog');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [query, setQuery] = useState('');

  const menuRecipeIds = useMemo(() => {
    const ids = new Set<string>();
    for (const day of DAY_ORDER) {
      for (const slot of Object.values(menu.days[day])) {
        if (slot.recipeId) ids.add(slot.recipeId);
        for (const sid of slot.sideIds) ids.add(sid);
      }
    }
    return ids;
  }, [menu]);

  const filteredRecipes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return recipesData.recipes
      .filter((r) => {
        if (filter === 'all') return r.category !== 'side';
        if (filter === 'in_menu') return menuRecipeIds.has(r.id);
        if (filter === 'clean_dinner') return r.category === 'dinner' && r.cleanliness === 'clean';
        if (filter === 'freezable') return r.freezable;
        return r.category === filter;
      })
      .filter(
        (r) =>
          !q ||
          r.title.toLowerCase().includes(q) ||
          r.ingredients.some((i) => i.name.toLowerCase().includes(q))
      )
      .sort((a, b) => a.title.localeCompare(b.title, 'es'));
  }, [recipesData.recipes, filter, query, menuRecipeIds]);

  const categoryLabel: Record<MealCategory, string> = {
    breakfast: 'Desayuno',
    snack: 'Merienda',
    lunch: 'Comida',
    dinner: 'Cena',
    side: 'Guarnición',
  };

  return (
    <div className="space-y-5">
      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-[#e6e0d2] bg-white p-1">
          <button
            type="button"
            onClick={() => setSubTab('catalog')}
            className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
              subTab === 'catalog'
                ? 'bg-[#2f6f5e] text-white'
                : 'text-[#526058] hover:text-[#1f2a24]'
            }`}
          >
            Recetario ({recipesData.recipes.filter((r) => r.category !== 'side').length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('guide')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-semibold transition ${
              subTab === 'guide'
                ? 'bg-[#2f6f5e] text-white'
                : 'text-[#526058] hover:text-[#1f2a24]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Guía BLW rápida
          </button>
        </div>

        <span className="text-xs text-[#64726a]">
          Cortes adaptados a: <strong className="text-[#1f2a24]">{STAGE_LABELS[stage].label}</strong>
        </span>
      </div>

      {subTab === 'catalog' ? (
        <>
          {/* Search & Filters */}
          <div className="space-y-3">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#738079]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por receta o ingrediente..."
                className="w-full rounded-2xl border border-[#e2dcd0] bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#2f6f5e]"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {FILTER_OPTIONS.map((opt) => {
                const active = filter === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setFilter(opt.key)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#1f2a24] text-white'
                        : 'border border-[#e4ded1] bg-white text-[#4f5d55] hover:border-[#2f6f5e]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grid */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredRecipes.map((recipe) => (
              <button
                key={recipe.id}
                type="button"
                onClick={() => onSelectRecipe(recipe)}
                className="flex flex-col rounded-3xl border border-[#e7e1d4] bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-[#2f6f5e]/60 hover:shadow-sm"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#f4f1e8] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#516058]">
                    {categoryLabel[recipe.category]}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#6b7770]">
                    <Clock className="h-3 w-3" /> {recipe.prepMinutes} min
                  </span>
                </div>
                <h3 className="font-display text-base font-bold leading-snug text-[#1f2a24]">
                  {recipe.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-xs text-[#5e6c64]">
                  {recipe.cutsByStage[stage]}
                </p>
                <div className="mt-3 flex flex-wrap gap-1 pt-1">
                  {recipe.cleanliness === 'clean' && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#e6f2ed] px-2 py-0.5 text-[10px] font-medium text-[#24594a]">
                      <Sparkles className="h-2.5 w-2.5" /> Limpia
                    </span>
                  )}
                  {recipe.freezable && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#e8f0f8] px-2 py-0.5 text-[10px] font-medium text-[#2c5282]">
                      <Snowflake className="h-2.5 w-2.5" /> Congelable
                    </span>
                  )}
                  {recipe.ironRich && (
                    <span className="rounded-full bg-[#f9ebe6] px-2 py-0.5 text-[10px] font-medium text-[#8c3a23]">
                      Hierro
                    </span>
                  )}
                  {recipe.allergens.map((a) => (
                    <span
                      key={a}
                      className="rounded-full bg-[#fff5ed] px-2 py-0.5 text-[10px] font-medium text-[#8f4419]"
                    >
                      {ALLERGEN_LABELS[a]}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>
          {filteredRecipes.length === 0 && (
            <div className="rounded-3xl border border-dashed border-[#ddd6c7] bg-white/60 py-10 text-center text-sm text-[#6b7770]">
              No hay recetas que coincidan con tu búsqueda.
            </div>
          )}
        </>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-3xl border border-[#f2d3c1] bg-[#fff7f1] p-5">
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#9a4016]">
              <ShieldAlert className="h-4 w-4" />
              Prohibiciones estrictas (&lt; 12 meses)
            </div>
            <ul className="space-y-1.5 text-sm text-[#5e2d16]">
              {recipesData.guidelines.prohibitedUnder12m.map((item, idx) => (
                <li key={idx}>• {item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-[#cfe3db] bg-[#eff7f4] p-5">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#24594a]">
              Regla de oro de la textura
            </h3>
            <p className="text-sm leading-relaxed text-[#1d3a31]">
              {recipesData.guidelines.goldenRuleTexture}
            </p>
            <h4 className="mt-4 mb-1 text-xs font-bold uppercase tracking-wide text-[#24594a]">
              Boniato exprés sin horno
            </h4>
            <p className="text-xs leading-relaxed text-[#2c5246]">
              {recipesData.guidelines.expressBoniato}
            </p>
          </div>

          <div className="rounded-3xl border border-[#e7e1d4] bg-white p-5">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#495750]">
              Protocolo de alérgenos (Regla de 3 días)
            </h3>
            <ul className="space-y-1.5 text-sm text-[#324039]">
              {recipesData.guidelines.allergenProtocol.map((item, idx) => (
                <li key={idx}>• {item}</li>
              ))}
            </ul>
            <h4 className="mt-4 mb-1 text-xs font-bold uppercase tracking-wide text-[#8c3a23]">
              Sinergia Hierro + Vitamina C
            </h4>
            <p className="text-xs leading-relaxed text-[#5c4034]">
              {recipesData.guidelines.ironVitCSynergy}
            </p>
          </div>

          <div className="space-y-4 rounded-3xl border border-[#e7e1d4] bg-white p-5">
            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#495750]">
                Trucos de agarre
              </h3>
              <ul className="space-y-1.5 text-sm text-[#324039]">
                {recipesData.guidelines.gripTricks.map((t, idx) => (
                  <li key={idx}>
                    <strong>{t.food}:</strong> {t.trick}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#495750]">
                Especias seguras (100 % puras, sin sal)
              </h3>
              <p className="text-xs text-[#4a5951]">
                <strong>Saladas:</strong> {recipesData.guidelines.safeSpices.savory.join(', ')}.
              </p>
              <p className="mt-1 text-xs text-[#4a5951]">
                <strong>Dulces:</strong> {recipesData.guidelines.safeSpices.sweet.join(', ')}.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
