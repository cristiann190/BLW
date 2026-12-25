import { useMemo, useState } from 'react';
import { X, Search, Snowflake, Sparkles } from 'lucide-react';
import type { AllergenId, MealCategory, Recipe } from '../types';
import { isRecipeAllowed } from '../lib/menuGenerator';

interface SwapMealModalProps {
  title: string;
  category: MealCategory;
  currentRecipeId: string | null;
  recipes: Recipe[];
  dairyFree: boolean;
  toleratedAllergens: AllergenId[];
  allowFreezer?: boolean;
  onSelect: (recipeId: string | null, opts?: { fromFreezer?: boolean; freezerLabel?: string }) => void;
  onClose: () => void;
}

export function SwapMealModal({
  title,
  category,
  currentRecipeId,
  recipes,
  dairyFree,
  toleratedAllergens,
  allowFreezer = false,
  onSelect,
  onClose,
}: SwapMealModalProps) {
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);

  const candidates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return recipes
      .filter((r) => r.category === category)
      .filter((r) => showAll || isRecipeAllowed(r, dairyFree, toleratedAllergens, true))
      .filter(
        (r) =>
          !q ||
          r.title.toLowerCase().includes(q) ||
          r.ingredients.some((i) => i.name.toLowerCase().includes(q))
      )
      .sort((a, b) => {
        if (category === 'dinner') {
          if (a.cleanliness === 'clean' && b.cleanliness !== 'clean') return -1;
          if (b.cleanliness === 'clean' && a.cleanliness !== 'clean') return 1;
        }
        return a.title.localeCompare(b.title, 'es');
      });
  }, [recipes, category, showAll, dairyFree, toleratedAllergens, query]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#18211c]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-[#e7e1d4] bg-[#fffdf9] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#efe9dc] px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#5a6a61]">
              Cambiar plato
            </p>
            <h2 className="font-display text-lg font-bold text-[#1f2a24]">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#5b6961] transition hover:bg-[#f2ede2]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 border-b border-[#efe9dc] bg-[#faf7f0] px-5 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#738079]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar receta o ingrediente..."
              className="w-full rounded-xl border border-[#ded7c8] bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-[#2f6f5e]"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#4b5a52]">
            <input
              type="checkbox"
              checked={showAll}
              onChange={(e) => setShowAll(e.target.checked)}
              className="rounded border-[#cfc8b8] text-[#2f6f5e]"
            />
            Mostrar también recetas con alérgenos no marcados
          </label>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-2">
            {allowFreezer && (
              <button
                type="button"
                onClick={() =>
                  onSelect(null, { fromFreezer: true, freezerLabel: 'Ración de cena congelada' })
                }
                className="flex w-full items-center justify-between rounded-2xl border border-[#cfe0f0] bg-[#f2f7fc] px-4 py-3 text-left transition hover:border-[#4b7eb3]"
              >
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[#1f456e]">
                    <Snowflake className="h-4 w-4" />
                    Tirar de congelador
                  </div>
                  <p className="mt-0.5 text-xs text-[#496a8d]">
                    No suma ingredientes a la lista de la compra de esta semana.
                  </p>
                </div>
              </button>
            )}

            {candidates.map((recipe) => {
              const active = recipe.id === currentRecipeId;
              return (
                <button
                  key={recipe.id}
                  type="button"
                  onClick={() => onSelect(recipe.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                    active
                      ? 'border-[#2f6f5e] bg-[#eff7f4]'
                      : 'border-[#ebe5d8] bg-white hover:border-[#b7cdc4]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#1f2a24]">{recipe.title}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                      {recipe.cleanliness === 'clean' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f2ed] px-2 py-0.5 text-[#24594a]">
                          <Sparkles className="h-3 w-3" /> Limpia
                        </span>
                      )}
                      {recipe.freezable && (
                        <span className="rounded-full bg-[#e8f0f8] px-2 py-0.5 text-[#2c5282]">
                          Congelable
                        </span>
                      )}
                      <span className="text-[#66736c]">{recipe.prepMinutes} min</span>
                    </div>
                  </div>
                  {active && (
                    <span className="shrink-0 rounded-full bg-[#2f6f5e] px-2 py-0.5 text-[11px] font-medium text-white">
                      Actual
                    </span>
                  )}
                </button>
              );
            })}

            {candidates.length === 0 && (
              <p className="py-8 text-center text-sm text-[#6b7770]">
                No hay recetas que coincidan con los filtros.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
