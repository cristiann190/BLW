import { useMemo, useState } from 'react';
import {
  Copy,
  Check,
  Plus,
  Trash2,
  ChevronDown,
  ChevronRight,
  ShoppingBasket,
  RotateCcw,
} from 'lucide-react';
import type { ManualShoppingItem, Recipe, WeeklyMenu } from '../types';
import { AISLE_LABELS, AISLE_ORDER } from '../lib/constants';
import { buildShoppingList, formatAmount, formatShoppingListText } from '../lib/shoppingList';

interface ShoppingListViewProps {
  menu: WeeklyMenu;
  recipes: Recipe[];
  checkedKeys: string[];
  manualItems: ManualShoppingItem[];
  onToggleChecked: (key: string) => void;
  onClearChecked: () => void;
  onAddManual: (name: string) => void;
  onToggleManual: (id: string) => void;
  onRemoveManual: (id: string) => void;
}

export function ShoppingListView({
  menu,
  recipes,
  checkedKeys,
  manualItems,
  onToggleChecked,
  onClearChecked,
  onAddManual,
  onToggleManual,
  onRemoveManual,
}: ShoppingListViewProps) {
  const [newItem, setNewItem] = useState('');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [showPantry, setShowPantry] = useState(false);
  const [copied, setCopied] = useState(false);

  const { freshItems, pantryItems, byAisle } = useMemo(
    () => buildShoppingList(menu, recipes),
    [menu, recipes]
  );

  const checkedSet = new Set(checkedKeys);
  const freshCheckedCount = freshItems.filter((i) => checkedSet.has(i.key)).length;
  const totalCount = freshItems.length + manualItems.length;
  const doneCount = freshCheckedCount + manualItems.filter((m) => m.checked).length;

  const handleCopy = async () => {
    const text = formatShoppingListText(
      menu,
      byAisle,
      AISLE_LABELS,
      manualItems.filter((m) => !m.checked).map((m) => m.name)
    );
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newItem.trim();
    if (!trimmed) return;
    onAddManual(trimmed);
    setNewItem('');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Summary & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#e7e1d4] bg-white p-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#eff7f4] text-[#2f6f5e]">
            <ShoppingBasket className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#1f2a24]">
              Lista de la compra
            </h2>
            <p className="text-xs text-[#5d6c64]">
              {doneCount} de {totalCount} productos marcados · Lotes dobles ya agrupados
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2f6f5e] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#25594b]"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copiado' : 'Copiar para WhatsApp'}
          </button>
          {doneCount > 0 && (
            <button
              type="button"
              onClick={onClearChecked}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#dcd5c6] bg-white px-3 py-2 text-xs font-semibold text-[#4c5b53] transition hover:bg-[#f4f0e7]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpiar marcados
            </button>
          )}
        </div>
      </div>

      {/* Manual items */}
      <div className="rounded-3xl border border-[#e7e1d4] bg-white p-4">
        <form onSubmit={handleAddSubmit} className="flex gap-2">
          <input
            type="text"
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            placeholder="Añadir algo extra (ej. leche fórmula, pañales, papel horno)..."
            className="flex-1 rounded-xl border border-[#ded7c8] bg-[#fcfaf5] px-3.5 py-2 text-sm outline-none focus:border-[#2f6f5e]"
          />
          <button
            type="submit"
            disabled={!newItem.trim()}
            className="inline-flex items-center gap-1 rounded-xl bg-[#1f2a24] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#314239] disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            Añadir
          </button>
        </form>
        {manualItems.length > 0 && (
          <ul className="mt-3 divide-y divide-[#f2ede3]">
            {manualItems.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 py-2">
                <label className="flex flex-1 cursor-pointer items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={m.checked}
                    onChange={() => onToggleManual(m.id)}
                    className="h-4 w-4 accent-[#2f6f5e]"
                  />
                  <span className={m.checked ? 'text-[#8c9690] line-through' : 'text-[#1f2a24]'}>
                    {m.name}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => onRemoveManual(m.id)}
                  className="rounded-lg p-1 text-[#8c9690] transition hover:bg-[#f6ece8] hover:text-[#9a3921]"
                  aria-label="Eliminar"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Grouped fresh items */}
      <div className="space-y-3">
        {AISLE_ORDER.map((aisle) => {
          const items = byAisle[aisle];
          if (!items || items.length === 0) return null;
          return (
            <div key={aisle} className="overflow-hidden rounded-3xl border border-[#e7e1d4] bg-white">
              <div className="flex items-center justify-between border-b border-[#f0ebe0] bg-[#faf7f0] px-4 py-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#42524a]">
                  {AISLE_LABELS[aisle]}
                </h3>
                <span className="text-[11px] font-medium text-[#707e76]">
                  {items.length} {items.length === 1 ? 'producto' : 'productos'}
                </span>
              </div>
              <ul className="divide-y divide-[#f2ede3]">
                {items.map((item) => {
                  const checked = checkedSet.has(item.key);
                  const expanded = expandedKey === item.key;
                  return (
                    <li key={item.key} className="px-4 py-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-sm">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggleChecked(item.key)}
                            className="h-4 w-4 shrink-0 accent-[#2f6f5e]"
                          />
                          <span
                            className={`truncate capitalize ${
                              checked ? 'text-[#8c9690] line-through' : 'font-medium text-[#1f2a24]'
                            }`}
                          >
                            {item.name}
                          </span>
                        </label>
                        <div className="flex shrink-0 items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              checked
                                ? 'bg-[#f4f1ea] text-[#8c9690]'
                                : 'bg-[#eff7f4] text-[#24594a]'
                            }`}
                          >
                            {formatAmount(item.totalAmount, item.unit)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setExpandedKey(expanded ? null : item.key)}
                            className="rounded-lg p-1 text-[#707e76] hover:bg-[#f4f1ea]"
                            title="Ver en qué recetas se usa"
                          >
                            {expanded ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>
                      {expanded && (
                        <div className="mt-2 ml-7 space-y-1 rounded-xl bg-[#faf7f0] px-3 py-2 text-xs text-[#54635b]">
                          {item.sources.map((src, idx) => (
                            <div key={idx} className="flex items-center justify-between gap-2">
                              <span>
                                <strong>{src.dayLabel}:</strong> {src.recipeTitle}
                              </span>
                              <span className="shrink-0 font-medium text-[#3b4c43]">
                                {formatAmount(src.amount, src.unit)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>

      {/* Collapsible pantry & spices */}
      {pantryItems.length > 0 && (
        <div className="overflow-hidden rounded-3xl border border-[#e7e1d4] bg-[#fcfaf4]">
          <button
            type="button"
            onClick={() => setShowPantry(!showPantry)}
            className="flex w-full items-center justify-between px-4 py-3 text-left"
          >
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#5a665f]">
                Despensa básica y especias (verificar en casa)
              </h3>
              <p className="text-[11px] text-[#7a867f]">
                {pantryItems.length} básicos como AOVE, especias puras sin sal, etc.
              </p>
            </div>
            {showPantry ? (
              <ChevronDown className="h-4 w-4 text-[#5a665f]" />
            ) : (
              <ChevronRight className="h-4 w-4 text-[#5a665f]" />
            )}
          </button>
          {showPantry && (
            <div className="flex flex-wrap gap-2 border-t border-[#eee8dc] px-4 py-3">
              {pantryItems.map((p) => (
                <span
                  key={p.key}
                  className="rounded-full border border-[#e2dccf] bg-white px-3 py-1 text-xs capitalize text-[#4a5951]"
                >
                  {p.name}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
