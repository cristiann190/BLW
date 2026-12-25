import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ShoppingBasket,
  BookOpen,
  Shuffle,
  SlidersHorizontal,
  CheckCircle2,
  Edit3,
} from 'lucide-react';
import type {
  AgeStage,
  AllergenId,
  DayKey,
  ManualShoppingItem,
  MealCategory,
  MealSlot,
  MenuIndexEntry,
  Recipe,
  RecipesFile,
  WeeklyMenu,
} from './types';
import { BATCH_PAIRS, DAY_LABELS, DAY_ORDER, STAGE_LABELS } from './lib/constants';
import { generateWeeklyMenu } from './lib/menuGenerator';
import { decodeMenuFromHash } from './lib/shareMenu';
import { WeeklyPlanView } from './components/WeeklyPlanView';
import { ShoppingListView } from './components/ShoppingListView';
import { RecipesView } from './components/RecipesView';
import { RecipeModal } from './components/RecipeModal';
import { SwapMealModal } from './components/SwapMealModal';
import { SettingsModal } from './components/SettingsModal';

type TabKey = 'plan' | 'shopping' | 'recipes';
type MealType = 'breakfast' | 'lunch' | 'snack' | 'dinner';

const STORAGE_DRAFT_KEY = 'blw_draft_menu_v1';
const STORAGE_CHECKED_PREFIX = 'blw_checked_';
const STORAGE_MANUAL_KEY = 'blw_manual_items_v1';

export default function App() {
  const [recipesData, setRecipesData] = useState<RecipesFile | null>(null);
  const [publishedMenu, setPublishedMenu] = useState<WeeklyMenu | null>(null);
  const [menu, setMenu] = useState<WeeklyMenu | null>(null);
  const [menuIndex, setMenuIndex] = useState<MenuIndexEntry[]>([]);
  const [isDraft, setIsDraft] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [tab, setTab] = useState<TabKey>('plan');
  const [showSettings, setShowSettings] = useState(false);
  const [checkedKeys, setCheckedKeys] = useState<string[]>([]);
  const [manualItems, setManualItems] = useState<ManualShoppingItem[]>([]);

  const [modalRecipe, setModalRecipe] = useState<{
    recipe: Recipe;
    sides: Recipe[];
    slotNote?: string;
    day?: DayKey;
    mealType?: MealType;
  } | null>(null);

  const [swapTarget, setSwapTarget] = useState<{
    day: DayKey;
    mealType: MealType;
  } | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const bust = Date.now();
        const [recipesRes, currentMenuRes, indexRes] = await Promise.all([
          fetch(`/data/recipes.json?v=${bust}`, { cache: 'no-store' }),
          fetch(`/data/current-menu.json?v=${bust}`, { cache: 'no-store' }),
          fetch(`/data/menus/index.json?v=${bust}`, { cache: 'no-store' }),
        ]);
        if (!recipesRes.ok || !currentMenuRes.ok) {
          throw new Error('No se pudieron cargar los datos del menú.');
        }
        const rData = (await recipesRes.json()) as RecipesFile;
        const cMenu = (await currentMenuRes.json()) as WeeklyMenu;
        const idxData = indexRes.ok ? ((await indexRes.json()) as MenuIndexEntry[]) : [];

        setRecipesData(rData);
        setPublishedMenu(cMenu);
        setMenuIndex(idxData);

        const sharedFromUrl = decodeMenuFromHash();
        if (sharedFromUrl) {
          setMenu(sharedFromUrl);
          setIsDraft(true);
          localStorage.setItem(STORAGE_DRAFT_KEY, JSON.stringify(sharedFromUrl));
          window.history.replaceState(null, '', window.location.pathname);
        } else {
          const savedDraft = localStorage.getItem(STORAGE_DRAFT_KEY);
          if (savedDraft) {
            setMenu(JSON.parse(savedDraft) as WeeklyMenu);
            setIsDraft(true);
          } else {
            setMenu(cMenu);
            setIsDraft(false);
          }
        }

        const savedManual = localStorage.getItem(STORAGE_MANUAL_KEY);
        if (savedManual) {
          setManualItems(JSON.parse(savedManual) as ManualShoppingItem[]);
        }
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Error cargando datos.');
      }
    }
    load();
  }, []);

  useEffect(() => {
    if (!menu) return;
    const saved = localStorage.getItem(`${STORAGE_CHECKED_PREFIX}${menu.weekId}`);
    setCheckedKeys(saved ? (JSON.parse(saved) as string[]) : []);
  }, [menu?.weekId]);

  const persistDraft = (next: WeeklyMenu) => {
    setMenu(next);
    setIsDraft(true);
    localStorage.setItem(STORAGE_DRAFT_KEY, JSON.stringify(next));
  };

  const handleLoadArchivedWeek = async (file: string) => {
    if (!publishedMenu) return;
    if (file === '__current__') {
      setMenu(publishedMenu);
      setIsDraft(false);
      localStorage.removeItem(STORAGE_DRAFT_KEY);
      return;
    }
    const res = await fetch(`/data/menus/${file}?v=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      const archived = (await res.json()) as WeeklyMenu;
      setMenu(archived);
      setIsDraft(false);
      localStorage.removeItem(STORAGE_DRAFT_KEY);
    }
  };

  const handleGenerateRandom = () => {
    if (!recipesData || !menu) return;
    const previousRecipeIds = DAY_ORDER.flatMap((d) =>
      Object.values(menu.days[d])
        .map((slot) => slot.recipeId)
        .filter((id): id is string => Boolean(id))
    );
    const next = generateWeeklyMenu({
      recipes: recipesData.recipes,
      stage: menu.stage,
      dairyFree: menu.dairyFree,
      toleratedAllergens: menu.toleratedAllergens,
      previousRecipeIds,
      weekId: menu.weekId,
      startDate: menu.startDate,
      title: menu.title,
    });
    persistDraft(next);
  };

  const handleResetToPublished = () => {
    if (!publishedMenu) return;
    localStorage.removeItem(STORAGE_DRAFT_KEY);
    setMenu(publishedMenu);
    setIsDraft(false);
  };

  const handleToggleChecked = (key: string) => {
    if (!menu) return;
    const next = checkedKeys.includes(key)
      ? checkedKeys.filter((k) => k !== key)
      : [...checkedKeys, key];
    setCheckedKeys(next);
    localStorage.setItem(`${STORAGE_CHECKED_PREFIX}${menu.weekId}`, JSON.stringify(next));
  };

  const handleClearChecked = () => {
    if (!menu) return;
    setCheckedKeys([]);
    localStorage.removeItem(`${STORAGE_CHECKED_PREFIX}${menu.weekId}`);
    const nextManual = manualItems.map((m) => ({ ...m, checked: false }));
    setManualItems(nextManual);
    localStorage.setItem(STORAGE_MANUAL_KEY, JSON.stringify(nextManual));
  };

  const handleAddManual = (name: string) => {
    const next = [...manualItems, { id: String(Date.now()), name, checked: false }];
    setManualItems(next);
    localStorage.setItem(STORAGE_MANUAL_KEY, JSON.stringify(next));
  };

  const handleToggleManual = (id: string) => {
    const next = manualItems.map((m) => (m.id === id ? { ...m, checked: !m.checked } : m));
    setManualItems(next);
    localStorage.setItem(STORAGE_MANUAL_KEY, JSON.stringify(next));
  };

  const handleRemoveManual = (id: string) => {
    const next = manualItems.filter((m) => m.id !== id);
    setManualItems(next);
    localStorage.setItem(STORAGE_MANUAL_KEY, JSON.stringify(next));
  };

  const handleCycleBatchMultiplier = (day: DayKey) => {
    if (!menu) return;
    const slot = menu.days[day].dinner;
    const current = slot.batchMultiplier ?? 1;
    const nextMult: 1 | 1.5 | 2 = current === 1 ? 1.5 : current === 1.5 ? 2 : 1;
    const updated: WeeklyMenu = {
      ...menu,
      days: {
        ...menu.days,
        [day]: {
          ...menu.days[day],
          dinner: {
            ...slot,
            batchMultiplier: nextMult,
          },
        },
      },
    };
    persistDraft(updated);
  };

  const handleApplySwap = (
    day: DayKey,
    mealType: MealType,
    recipeId: string | null,
    opts?: { fromFreezer?: boolean; freezerLabel?: string }
  ) => {
    if (!menu) return;
    const currentSlot = menu.days[day][mealType];
    const nextDays = { ...menu.days };

    // If swapping a batched dinner (L+X, M+J, V+D) to a normal recipe, sync its partner day!
    const batchDef =
      mealType === 'dinner'
        ? BATCH_PAIRS.find((b) => b.cookDay === day || b.repeatDay === day)
        : undefined;

    if (batchDef && !opts?.fromFreezer && recipeId) {
      nextDays[batchDef.cookDay] = {
        ...nextDays[batchDef.cookDay],
        dinner: {
          ...nextDays[batchDef.cookDay].dinner,
          recipeId,
          fromFreezer: false,
          freezerLabel: undefined,
          batchGroup: batchDef.group,
          batchPart: 'A',
          batchMultiplier: nextDays[batchDef.cookDay].dinner.batchMultiplier ?? 1,
        },
      };
      nextDays[batchDef.repeatDay] = {
        ...nextDays[batchDef.repeatDay],
        dinner: {
          ...nextDays[batchDef.repeatDay].dinner,
          recipeId,
          fromFreezer: false,
          freezerLabel: undefined,
          batchGroup: batchDef.group,
          batchPart: 'B',
        },
      };
    } else {
      nextDays[day] = {
        ...nextDays[day],
        [mealType]: {
          ...currentSlot,
          recipeId,
          fromFreezer: Boolean(opts?.fromFreezer),
          freezerLabel: opts?.freezerLabel,
        },
      };
    }

    persistDraft({ ...menu, days: nextDays });
    setSwapTarget(null);
  };

  const handleUpdateStage = (stage: AgeStage) => {
    if (!menu) return;
    persistDraft({ ...menu, stage });
  };

  const handleToggleDairyFree = () => {
    if (!menu) return;
    persistDraft({ ...menu, dairyFree: !menu.dairyFree });
  };

  const handleToggleAllergen = (allergen: AllergenId) => {
    if (!menu) return;
    const exists = menu.toleratedAllergens.includes(allergen);
    const next = exists
      ? menu.toleratedAllergens.filter((a) => a !== allergen)
      : [...menu.toleratedAllergens, allergen];
    persistDraft({ ...menu, toleratedAllergens: next });
  };

  const recipeMap = useMemo(
    () => new Map((recipesData?.recipes ?? []).map((r) => [r.id, r])),
    [recipesData]
  );

  if (loadError) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-center">
        <div className="max-w-md rounded-3xl border border-[#f2d3c1] bg-white p-6 shadow-sm">
          <h1 className="font-display text-xl font-bold text-[#9a4016]">Error al cargar</h1>
          <p className="mt-2 text-sm text-[#5f3520]">{loadError}</p>
        </div>
      </div>
    );
  }

  if (!recipesData || !menu) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <p className="text-sm font-medium text-[#5c6b63]">Cargando planificador BLW...</p>
      </div>
    );
  }

  const openRecipeFromSlot = (day: DayKey, mealType: MealType, slot: MealSlot) => {
    if (!slot.recipeId) return;
    const recipe = recipeMap.get(slot.recipeId);
    if (!recipe) return;
    const sides = slot.sideIds.map((id) => recipeMap.get(id)).filter((r): r is Recipe => Boolean(r));
    setModalRecipe({
      recipe,
      sides,
      slotNote: `${DAY_LABELS[day]}${slot.note ? ` · ${slot.note}` : ''}`,
      day,
      mealType,
    });
  };

  const swapMealCategory: MealCategory = swapTarget ? swapTarget.mealType : 'dinner';

  return (
    <div className="min-h-screen pb-16">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#e9e3d5] bg-[#fbfaf6]/92 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#2f6f5e] text-lg shadow-xs">
              🥑
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg font-bold leading-none text-[#1f2a24] sm:text-xl">
                  Menús BLW
                </h1>
                {isDraft ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#fdf1e2] px-2 py-0.5 text-[10px] font-semibold text-[#9a4d17]">
                    <Edit3 className="h-2.5 w-2.5" /> Borrador local
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f2ed] px-2 py-0.5 text-[10px] font-semibold text-[#24594a]">
                    <CheckCircle2 className="h-3 w-3" /> Publicado
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-[#64726a]">
                {menu.title} · {STAGE_LABELS[menu.stage].label}
                {menu.dairyFree ? ' · Sin lácteos' : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {menuIndex.length > 1 && (
              <select
                value={isDraft ? '__draft__' : menu.weekId}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '__draft__') return;
                  const entry = menuIndex.find((m) => m.weekId === val);
                  if (entry) handleLoadArchivedWeek(entry.file);
                }}
                className="rounded-xl border border-[#ddd6c7] bg-white px-2.5 py-2 text-xs font-medium text-[#3b4a42] outline-none"
              >
                {isDraft && <option value="__draft__">Borrador actual</option>}
                {menuIndex.map((entry) => (
                  <option key={entry.weekId} value={entry.weekId}>
                    {entry.title}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={handleGenerateRandom}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2f6f5e] px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#24594a]"
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Generar menú</span>
              <span className="sm:hidden">Generar</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#dad3c4] bg-white px-3 py-2 text-xs font-semibold text-[#2d3b33] transition hover:border-[#2f6f5e]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ajustes</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-[1440px] gap-1 px-4 pb-2.5 sm:px-6">
          {(
            [
              { key: 'plan', label: 'Planning semanal', icon: CalendarDays },
              { key: 'shopping', label: 'Lista de compra', icon: ShoppingBasket },
              { key: 'recipes', label: 'Recetario y guía', icon: BookOpen },
            ] as Array<{ key: TabKey; label: string; icon: typeof CalendarDays }>
          ).map(({ key, label, icon: Icon }) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-[#1f2a24] text-white'
                    : 'text-[#54635b] hover:bg-[#efeae0] hover:text-[#1f2a24]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
        {tab === 'plan' && (
          <WeeklyPlanView
            menu={menu}
            recipes={recipesData.recipes}
            onOpenRecipe={openRecipeFromSlot}
            onSwapMeal={(day, mealType) => setSwapTarget({ day, mealType })}
            onCycleBatchMultiplier={handleCycleBatchMultiplier}
          />
        )}

        {tab === 'shopping' && (
          <ShoppingListView
            menu={menu}
            recipes={recipesData.recipes}
            checkedKeys={checkedKeys}
            manualItems={manualItems}
            onToggleChecked={handleToggleChecked}
            onClearChecked={handleClearChecked}
            onAddManual={handleAddManual}
            onToggleManual={handleToggleManual}
            onRemoveManual={handleRemoveManual}
          />
        )}

        {tab === 'recipes' && (
          <RecipesView
            recipesData={recipesData}
            menu={menu}
            stage={menu.stage}
            onSelectRecipe={(recipe) => setModalRecipe({ recipe, sides: [] })}
          />
        )}
      </main>

      {/* Recipe Detail Modal */}
      {modalRecipe && (
        <RecipeModal
          recipe={modalRecipe.recipe}
          sides={modalRecipe.sides}
          stage={menu.stage}
          slotNote={modalRecipe.slotNote}
          onClose={() => setModalRecipe(null)}
          onSwap={
            modalRecipe.day && modalRecipe.mealType
              ? () => {
                  const target = { day: modalRecipe.day!, mealType: modalRecipe.mealType! };
                  setModalRecipe(null);
                  setSwapTarget(target);
                }
              : undefined
          }
        />
      )}

      {/* Swap Meal Modal */}
      {swapTarget && (
        <SwapMealModal
          title={`${DAY_LABELS[swapTarget.day]} · ${
            swapTarget.mealType === 'breakfast'
              ? 'Desayuno'
              : swapTarget.mealType === 'snack'
                ? 'Merienda'
                : swapTarget.mealType === 'lunch'
                  ? 'Comida'
                  : 'Cena'
          }`}
          category={swapMealCategory}
          currentRecipeId={menu.days[swapTarget.day][swapTarget.mealType].recipeId}
          recipes={recipesData.recipes}
          dairyFree={menu.dairyFree}
          toleratedAllergens={menu.toleratedAllergens}
          allowFreezer={swapTarget.mealType === 'dinner'}
          onSelect={(recipeId, opts) =>
            handleApplySwap(swapTarget.day, swapTarget.mealType, recipeId, opts)
          }
          onClose={() => setSwapTarget(null)}
        />
      )}

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          menu={menu}
          isDraft={isDraft}
          onUpdateStage={handleUpdateStage}
          onToggleDairyFree={handleToggleDairyFree}
          onToggleAllergen={handleToggleAllergen}
          onImportMenu={(imported) => persistDraft(imported)}
          onResetToPublished={handleResetToPublished}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
