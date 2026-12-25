import { useState } from 'react';
import { X, Download, Upload, Share2, RotateCcw, Check } from 'lucide-react';
import type { AgeStage, AllergenId, WeeklyMenu } from '../types';
import { ALLERGEN_LABELS, STAGE_LABELS } from '../lib/constants';
import { encodeMenuToUrl } from '../lib/shareMenu';

interface SettingsModalProps {
  menu: WeeklyMenu;
  isDraft: boolean;
  onUpdateStage: (stage: AgeStage) => void;
  onToggleDairyFree: () => void;
  onToggleAllergen: (allergen: AllergenId) => void;
  onImportMenu: (menu: WeeklyMenu) => void;
  onResetToPublished: () => void;
  onClose: () => void;
}

const ALLERGEN_LIST: AllergenId[] = [
  'huevo',
  'gluten',
  'sesamo',
  'pescado',
  'soja',
  'frutos_secos',
  'moluscos',
  'apio',
];

export function SettingsModal({
  menu,
  isDraft,
  onUpdateStage,
  onToggleDairyFree,
  onToggleAllergen,
  onImportMenu,
  onResetToPublished,
  onClose,
}: SettingsModalProps) {
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const [copiedState, setCopiedState] = useState<'none' | 'link' | 'json'>('none');

  const handleCopyShareLink = async () => {
    const link = encodeMenuToUrl(menu);
    await navigator.clipboard.writeText(link);
    setCopiedState('link');
    setTimeout(() => setCopiedState('none'), 2200);
  };

  const handleCopyJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(menu, null, 2));
    setCopiedState('json');
    setTimeout(() => setCopiedState('none'), 2200);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(menu, null, 2) + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `current-menu-${menu.weekId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    setImportError('');
    try {
      const parsed = JSON.parse(importText) as WeeklyMenu;
      if (!parsed || !parsed.days || !parsed.weekId) {
        setImportError('El JSON no tiene la estructura esperada de un menú semanal.');
        return;
      }
      onImportMenu({ ...parsed, generatedBy: 'imported' });
      setImportText('');
      onClose();
    } catch {
      setImportError('JSON inválido. Revisa que esté copiado completo.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#18211c]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-[#e7e1d4] bg-[#fffdf9] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#efe9dc] bg-[#fffdf9]/95 px-5 py-4 backdrop-blur">
          <h2 className="font-display text-xl font-bold text-[#1f2a24]">Ajustes y datos</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#5b6961] transition hover:bg-[#f2ede2]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-5">
          {/* Age stage */}
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#495750]">
              Etapa del bebé (adapta cortes y texturas)
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {(['6-8m', '9-11m', '12m+'] as AgeStage[]).map((stage) => {
                const active = menu.stage === stage;
                return (
                  <button
                    key={stage}
                    type="button"
                    onClick={() => onUpdateStage(stage)}
                    className={`rounded-2xl border p-3 text-left transition ${
                      active
                        ? 'border-[#2f6f5e] bg-[#eff7f4] text-[#1f3b32]'
                        : 'border-[#e7e1d4] bg-white text-[#4f5d55] hover:border-[#b7cdc4]'
                    }`}
                  >
                    <div className="text-sm font-bold">{STAGE_LABELS[stage].label}</div>
                    <div className="mt-0.5 text-[11px] opacity-80">{STAGE_LABELS[stage].hint}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dietary & allergens */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#495750]">
              Restricciones y alérgenos tolerados
            </h3>
            <label className="flex items-center justify-between rounded-2xl border border-[#e7e1d4] bg-white px-4 py-3 text-sm">
              <span className="font-medium text-[#1f2a24]">Sin lácteos por defecto</span>
              <input
                type="checkbox"
                checked={menu.dairyFree}
                onChange={onToggleDairyFree}
                className="h-4 w-4 accent-[#2f6f5e]"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {ALLERGEN_LIST.map((allergen) => {
                const checked = menu.toleratedAllergens.includes(allergen);
                return (
                  <button
                    key={allergen}
                    type="button"
                    onClick={() => onToggleAllergen(allergen)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      checked
                        ? 'border-[#2f6f5e] bg-[#2f6f5e] text-white'
                        : 'border-[#dcd5c6] bg-white text-[#53625a] hover:border-[#2f6f5e]'
                    }`}
                  >
                    {checked ? '✓ ' : '+ '}
                    {ALLERGEN_LABELS[allergen]}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#6b7770]">
              Al generar un nuevo menú aleatorio, solo se incluirán recetas cuyos alérgenos estén marcados como tolerados.
            </p>
          </div>

          {/* Share & Export */}
          <div className="space-y-2.5 border-t border-[#efe9dc] pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#495750]">
              Compartir o publicar en GitHub
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#d6cfc0] bg-white px-3 py-2.5 text-xs font-semibold text-[#1f2a24] transition hover:border-[#2f6f5e]"
              >
                {copiedState === 'link' ? <Check className="h-4 w-4 text-[#2f6f5e]" /> : <Share2 className="h-4 w-4" />}
                {copiedState === 'link' ? 'Enlace copiado' : 'Copiar enlace borrador'}
              </button>
              <button
                type="button"
                onClick={handleCopyJson}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#d6cfc0] bg-white px-3 py-2.5 text-xs font-semibold text-[#1f2a24] transition hover:border-[#2f6f5e]"
              >
                {copiedState === 'json' ? <Check className="h-4 w-4 text-[#2f6f5e]" /> : <Download className="h-4 w-4" />}
                {copiedState === 'json' ? 'JSON copiado' : 'Copiar JSON'}
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2f6f5e] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#25594b]"
              >
                <Download className="h-4 w-4" />
                Descargar current-menu.json
              </button>
              {isDraft && (
                <button
                  type="button"
                  onClick={() => {
                    onResetToPublished();
                    onClose();
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#eccdc0] bg-[#fff5f0] px-3 py-2.5 text-xs font-semibold text-[#8c3a23] transition hover:bg-[#fdeae1]"
                >
                  <RotateCcw className="h-4 w-4" />
                  Restaurar publicado
                </button>
              )}
            </div>
          </div>

          {/* Import JSON */}
          <div className="space-y-2 border-t border-[#efe9dc] pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#495750]">
              Importar JSON desde un chat externo
            </h3>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              rows={4}
              placeholder='Pega aquí el contenido JSON de un menú semanal...'
              className="w-full rounded-xl border border-[#ded7c8] bg-white p-3 font-mono text-xs outline-none focus:border-[#2f6f5e]"
            />
            {importError && <p className="text-xs font-medium text-[#b83227]">{importError}</p>}
            <button
              type="button"
              onClick={handleImport}
              disabled={!importText.trim()}
              className="inline-flex items-center gap-2 rounded-xl border border-[#2f6f5e] bg-[#eff7f4] px-4 py-2 text-xs font-semibold text-[#24594a] disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              Cargar menú JSON
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
