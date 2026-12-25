import { useState } from 'react';
import {
  Sparkles,
  Snowflake,
  ArrowLeftRight,
  School,
  Clock,
  Coffee,
  Apple,
  Sun,
  Moon,
} from 'lucide-react';
import type { DayKey, MealSlot, Recipe, WeeklyMenu } from '../types';
import { DAY_LABELS, DAY_ORDER, DAY_SHORT_LABELS } from '../lib/constants';

type MealType = 'breakfast' | 'lunch' | 'snack' | 'dinner';

const MEAL_META: Record<MealType, { label: string; icon: typeof Coffee }> = {
  breakfast: { label: 'Desayuno', icon: Coffee },
  lunch: { label: 'Comida', icon: Sun },
  snack: { label: 'Merienda', icon: Apple },
  dinner: { label: 'Cena', icon: Moon },
};

interface WeeklyPlanViewProps {
  menu: WeeklyMenu;
  recipes: Recipe[];
  onOpenRecipe: (day: DayKey, mealType: MealType, slot: MealSlot) => void;
  onSwapMeal: (day: DayKey, mealType: MealType) => void;
  onCycleBatchMultiplier: (day: DayKey) => void;
}

export function WeeklyPlanView({
  menu,
  recipes,
  onOpenRecipe,
  onSwapMeal,
  onCycleBatchMultiplier,
}: WeeklyPlanViewProps) {
  const recipeMap = new Map(recipes.map((r) => [r.id, r]));

  const todayIndex = (() => {
    const jsDay = new Date().getDay(); // 0=Sun..6=Sat
    return jsDay === 0 ? 6 : jsDay - 1;
  })();

  const [selectedDay, setSelectedDay] = useState<DayKey>(DAY_ORDER[todayIndex]);

  const renderSlotCard = (day: DayKey, mealType: MealType, compact = false) => {
    const slot = menu.days[day][mealType];
    const MetaIcon = MEAL_META[mealType].icon;

    if (slot.daycare) {
      return (
        <div
          key={mealType}
          className="flex items-center justify-between gap-2 rounded-2xl border border-dashed border-[#ded8ca] bg-[#f7f4ec]/80 px-3 py-2.5 text-xs text-[#6e7a73]"
        >
          <div className="flex items-center gap-2">
            <School className="h-3.5 w-3.5 text-[#87928b]" />
            <span className="font-medium">Comida · Guardería</span>
          </div>
          <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-medium">
            No planificar
          </span>
        </div>
      );
    }

    if (slot.fromFreezer) {
      return (
        <div
          key={mealType}
          className="group rounded-2xl border border-[#cde0f2] bg-[#f2f7fc] p-3 transition hover:border-[#78a4cf]"
        >
          <div className="mb-1 flex items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[#2c5282]">
              <MetaIcon className="h-3 w-3" />
              {MEAL_META[mealType].label}
            </span>
            <button
              type="button"
              onClick={() => onSwapMeal(day, mealType)}
              className="rounded-lg p-1 text-[#4c7199] transition hover:bg-white"
              title="Cambiar plato"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-1.5 text-sm font-semibold text-[#1e436a]">
            <Snowflake className="h-4 w-4 shrink-0" />
            <span>{slot.freezerLabel ?? 'Tirar de congelador'}</span>
          </div>
          {slot.sideIds.length > 0 && (
            <p className="mt-1 text-[11px] text-[#45678b]">
              + {slot.sideIds.map((id) => recipeMap.get(id)?.title).filter(Boolean).join(', ')}
            </p>
          )}
        </div>
      );
    }

    const recipe = slot.recipeId ? recipeMap.get(slot.recipeId) : null;
    const sides = slot.sideIds.map((id) => recipeMap.get(id)).filter((r): r is Recipe => Boolean(r));
    const isDinner = mealType === 'dinner';
    const isCookBatch = isDinner && slot.batchPart === 'A';
    const isRepeatBatch = isDinner && slot.batchPart === 'B';
    const multiplier = slot.batchMultiplier ?? 1;

    return (
      <div
        key={mealType}
        onClick={() => recipe && onOpenRecipe(day, mealType, slot)}
        className={`group cursor-pointer rounded-2xl border p-3 transition ${
          isDinner
            ? isCookBatch
              ? 'border-[#b9d9cd] bg-[#f2f9f6] hover:border-[#2f6f5e]'
              : 'border-[#dfe9e4] bg-[#fafdfb] hover:border-[#2f6f5e]'
            : 'border-[#ebe5d8] bg-white hover:border-[#c3d5cd]'
        }`}
      >
        <div className="mb-1.5 flex items-center justify-between gap-1.5">
          <span
            className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide ${
              isDinner ? 'text-[#24594a]' : 'text-[#66736c]'
            }`}
          >
            <MetaIcon className="h-3 w-3" />
            {MEAL_META[mealType].label}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSwapMeal(day, mealType);
            }}
            className="rounded-lg p-1 text-[#707d76] transition hover:bg-[#efeae0] hover:text-[#1f2a24]"
            title="Cambiar plato"
            aria-label="Cambiar plato"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className={`font-semibold leading-snug text-[#1f2a24] ${compact ? 'text-[13px]' : 'text-sm'}`}>
          {recipe ? (compact ? recipe.shortTitle ?? recipe.title : recipe.title) : 'Sin asignar'}
        </p>

        {sides.length > 0 && (
          <p className="mt-1 text-[11px] leading-snug text-[#5c6b63]">
            + {sides.map((s) => s.title).join(', ')}
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-1">
          {isCookBatch && (
            <span className="rounded-full bg-[#2f6f5e] px-2 py-0.5 text-[10px] font-semibold text-white">
              Lote {slot.batchGroup}A · Cocinar
            </span>
          )}
          {isRepeatBatch && (
            <span className="rounded-full bg-[#dcece6] px-2 py-0.5 text-[10px] font-semibold text-[#235647]">
              Lote {slot.batchGroup}B · Repetir
            </span>
          )}
          {isDinner && recipe?.cleanliness === 'clean' && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#e6f2ed] px-1.5 py-0.5 text-[10px] font-medium text-[#24594a]">
              <Sparkles className="h-2.5 w-2.5" /> Limpia
            </span>
          )}
          {recipe?.express && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#fdf1e2] px-1.5 py-0.5 text-[10px] font-medium text-[#9a4d17]">
              <Clock className="h-2.5 w-2.5" /> {recipe.prepMinutes}m
            </span>
          )}
          {isCookBatch && recipe?.freezable && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCycleBatchMultiplier(day);
              }}
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold transition ${
                multiplier > 1
                  ? 'border-[#2c5282] bg-[#e3eef9] text-[#1e436a]'
                  : 'border-[#c9d6e2] bg-white text-[#466380] hover:border-[#2c5282]'
              }`}
              title="Multiplicar lote para hacer extra y congelar"
            >
              <Snowflake className="h-2.5 w-2.5" />
              {multiplier === 1 ? '+ Congelar' : `×${multiplier} (+freeze)`}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Mobile Day Selector */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
        {DAY_ORDER.map((day, idx) => {
          const active = selectedDay === day;
          const isToday = idx === todayIndex;
          return (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(day)}
              className={`relative shrink-0 rounded-2xl px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-[#2f6f5e] text-white shadow-sm'
                  : 'border border-[#e6e0d2] bg-white text-[#4d5c54]'
              }`}
            >
              {DAY_SHORT_LABELS[day]}
              {isToday && (
                <span
                  className={`ml-1 inline-block h-1.5 w-1.5 rounded-full ${
                    active ? 'bg-[#ffe49e]' : 'bg-[#2f6f5e]'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Mobile Selected Day View */}
      <div className="space-y-3 lg:hidden">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display text-xl font-bold text-[#1f2a24]">
            {DAY_LABELS[selectedDay]}
          </h2>
          {selectedDay === DAY_ORDER[todayIndex] && (
            <span className="rounded-full bg-[#e6f2ed] px-2.5 py-0.5 text-[11px] font-semibold text-[#24594a]">
              Hoy
            </span>
          )}
        </div>
        {renderSlotCard(selectedDay, 'breakfast')}
        {renderSlotCard(selectedDay, 'lunch')}
        {renderSlotCard(selectedDay, 'snack')}
        {renderSlotCard(selectedDay, 'dinner')}
      </div>

      {/* Desktop Weekly Grid */}
      <div className="hidden gap-3 lg:grid lg:grid-cols-7">
        {DAY_ORDER.map((day, idx) => {
          const isToday = idx === todayIndex;
          const isWeekend = day === 'sabado' || day === 'domingo';
          return (
            <div
              key={day}
              className={`flex flex-col gap-2.5 rounded-3xl border p-3 ${
                isToday
                  ? 'border-[#2f6f5e]/50 bg-[#f6fbf9] shadow-sm'
                  : isWeekend
                    ? 'border-[#e6dece] bg-[#fcf8f0]'
                    : 'border-[#ece6d9] bg-[#fdfbf7]'
              }`}
            >
              <div className="flex items-center justify-between px-1">
                <span className="font-display text-base font-bold text-[#1f2a24]">
                  {DAY_LABELS[day]}
                </span>
                {isToday ? (
                  <span className="rounded-full bg-[#2f6f5e] px-2 py-0.5 text-[10px] font-semibold text-white">
                    Hoy
                  </span>
                ) : isWeekend ? (
                  <span className="rounded-full bg-[#f1e7d5] px-2 py-0.5 text-[10px] font-medium text-[#7c5828]">
                    Finde
                  </span>
                ) : null}
              </div>

              {renderSlotCard(day, 'breakfast', true)}
              {renderSlotCard(day, 'lunch', true)}
              {renderSlotCard(day, 'snack', true)}
              {renderSlotCard(day, 'dinner', true)}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-[#ebe5d8] bg-white/80 px-4 py-3 text-xs text-[#54635b]">
        <span className="font-semibold text-[#1f2a24]">Batch cooking cenas:</span>
        <span>
          <strong className="text-[#24594a]">Lote 1:</strong> Lunes y Miércoles
        </span>
        <span>
          <strong className="text-[#24594a]">Lote 2:</strong> Martes y Jueves
        </span>
        <span>
          <strong className="text-[#24594a]">Lote 3:</strong> Viernes y Domingo
        </span>
        <span className="text-[#345c85]">
          Pulsa <strong>+ Congelar</strong> en un lote para escalar la lista de la compra.
        </span>
      </div>
    </div>
  );
}
