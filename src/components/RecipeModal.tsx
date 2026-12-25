import { X, Clock, Snowflake, Sparkles, ShieldAlert, ArrowLeftRight, CheckCircle2 } from 'lucide-react';
import type { AgeStage, Recipe } from '../types';
import { ALLERGEN_LABELS, STAGE_LABELS } from '../lib/constants';
import { formatAmount } from '../lib/shoppingList';

interface RecipeModalProps {
  recipe: Recipe;
  sides?: Recipe[];
  stage: AgeStage;
  slotNote?: string;
  onClose: () => void;
  onSwap?: () => void;
}

export function RecipeModal({ recipe, sides = [], stage, slotNote, onClose, onSwap }: RecipeModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#18211c]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-[#e7e1d4] bg-[#fffdf9] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#efe9dc] bg-[#fffdf9]/95 px-5 py-4 backdrop-blur">
          <div className="min-w-0">
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
              {recipe.cleanliness === 'clean' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f2ed] px-2.5 py-0.5 text-xs font-medium text-[#24594a]">
                  <Sparkles className="h-3 w-3" />
                  Cena/Plato limpio
                </span>
              )}
              {recipe.freezable && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e8f0f8] px-2.5 py-0.5 text-xs font-medium text-[#2c5282]">
                  <Snowflake className="h-3 w-3" />
                  Congelable
                </span>
              )}
              {recipe.express && (
                <span className="rounded-full bg-[#fdf1e2] px-2.5 py-0.5 text-xs font-medium text-[#9a4d17]">
                  Exprés
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-[#f4f1e8] px-2.5 py-0.5 text-xs font-medium text-[#526058]">
                <Clock className="h-3 w-3" />
                {recipe.prepMinutes} min
              </span>
            </div>
            <h2 className="font-display text-xl font-bold leading-tight text-[#1f2a24] sm:text-2xl">
              {recipe.title}
            </h2>
            {slotNote && (
              <p className="mt-1 text-xs font-medium text-[#2f6f5e]">{slotNote}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#5b6961] transition hover:bg-[#f2ede2] hover:text-[#1f2a24]"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* Cut & Texture for active stage */}
          <div className="rounded-2xl border border-[#cfe3db] bg-[#eff7f4] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-[#24594a]">
                Corte y textura · {STAGE_LABELS[stage].label}
              </span>
              <span className="text-[11px] text-[#3d6b5e]">{STAGE_LABELS[stage].hint}</span>
            </div>
            <p className="mt-1.5 text-sm font-medium text-[#1b3a31]">
              {recipe.cutsByStage[stage]}
            </p>
          </div>

          {/* Nutrition & Allergens */}
          <div className="flex flex-wrap gap-2 text-xs">
            {recipe.ironRich && (
              <span className="rounded-full bg-[#f9ebe6] px-2.5 py-1 font-medium text-[#8c3a23]">
                Rico en Hierro
              </span>
            )}
            {recipe.vitC && (
              <span className="rounded-full bg-[#fef4dc] px-2.5 py-1 font-medium text-[#8a5b0c]">
                Vitamina C
              </span>
            )}
            {recipe.dairyFree && (
              <span className="rounded-full bg-[#f3f0e8] px-2.5 py-1 font-medium text-[#4e5b53]">
                Sin lácteos
              </span>
            )}
            {recipe.allergens.length > 0 ? (
              recipe.allergens.map((a) => (
                <span
                  key={a}
                  className="rounded-full border border-[#edd2bd] bg-[#fff5ed] px-2.5 py-1 font-medium text-[#8f4419]"
                >
                  Alérgeno: {ALLERGEN_LABELS[a]}
                </span>
              ))
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#eef4f1] px-2.5 py-1 font-medium text-[#3b6154]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Sin alérgenos principales
              </span>
            )}
          </div>

          {/* Safety Notes */}
          {recipe.safetyNotes && recipe.safetyNotes.length > 0 && (
            <div className="rounded-2xl border border-[#f2d3c1] bg-[#fff7f1] p-4">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#9a4016]">
                <ShieldAlert className="h-4 w-4" />
                Seguridad BLW
              </div>
              <ul className="space-y-1 text-sm text-[#6b3317]">
                {recipe.safetyNotes.map((note, idx) => (
                  <li key={idx}>• {note}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Ingredients */}
          <div>
            <h3 className="mb-2.5 text-sm font-bold uppercase tracking-wide text-[#495750]">
              Ingredientes (por preparación base)
            </h3>
            <ul className="divide-y divide-[#f1ece2] rounded-2xl border border-[#ebe5d8] bg-white">
              {recipe.ingredients.map((ing, idx) => (
                <li key={idx} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                  <span className="capitalize text-[#1f2a24]">
                    {ing.name}
                    {ing.note && (
                      <span className="ml-1.5 text-xs lowercase text-[#6b7770]">({ing.note})</span>
                    )}
                  </span>
                  <span className="shrink-0 rounded-full bg-[#f5f2ea] px-2.5 py-0.5 text-xs font-semibold text-[#3f4f46]">
                    {formatAmount(ing.amount, ing.unit)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Preparation steps */}
          <div>
            <h3 className="mb-2.5 text-sm font-bold uppercase tracking-wide text-[#495750]">
              Preparación
            </h3>
            <ol className="space-y-2.5">
              {recipe.steps.map((step, idx) => (
                <li key={idx} className="flex gap-3 text-sm leading-relaxed text-[#2a3730]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2f6f5e] text-xs font-bold text-white">
                    {idx + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Sides / garnishes */}
          {sides.length > 0 && (
            <div className="rounded-2xl border border-[#ebe5d8] bg-[#faf7f0] p-4">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#495750]">
                Acompañamiento / Fruta sugerida
              </h3>
              <div className="space-y-2">
                {sides.map((side) => (
                  <div key={side.id} className="rounded-xl bg-white p-3 text-sm shadow-2xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#1f2a24]">{side.title}</span>
                      {side.vitC && (
                        <span className="rounded-full bg-[#fef4dc] px-2 py-0.5 text-[11px] font-medium text-[#8a5b0c]">
                          Vitamina C
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#54635b]">
                      {side.cutsByStage[stage]}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {onSwap && (
            <div className="flex justify-end border-t border-[#efe9dc] pt-4">
              <button
                type="button"
                onClick={onSwap}
                className="inline-flex items-center gap-2 rounded-xl border border-[#d6cfc0] bg-white px-4 py-2 text-sm font-semibold text-[#1f2a24] transition hover:border-[#2f6f5e] hover:text-[#2f6f5e]"
              >
                <ArrowLeftRight className="h-4 w-4" />
                Cambiar este plato
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
