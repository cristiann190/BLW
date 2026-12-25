import type { AgeStage, AllergenId, DayKey, ShoppingAisle } from '../types';

export const DAY_ORDER: DayKey[] = [
  'lunes',
  'martes',
  'miercoles',
  'jueves',
  'viernes',
  'sabado',
  'domingo',
];

export const WEEKDAY_KEYS: DayKey[] = [
  'lunes',
  'martes',
  'miercoles',
  'jueves',
  'viernes',
];

export const DAY_LABELS: Record<DayKey, string> = {
  lunes: 'Lunes',
  martes: 'Martes',
  miercoles: 'Miércoles',
  jueves: 'Jueves',
  viernes: 'Viernes',
  sabado: 'Sábado',
  domingo: 'Domingo',
};

export const DAY_SHORT_LABELS: Record<DayKey, string> = {
  lunes: 'Lun',
  martes: 'Mar',
  miercoles: 'Mié',
  jueves: 'Jue',
  viernes: 'Vie',
  sabado: 'Sáb',
  domingo: 'Dom',
};

export const STAGE_LABELS: Record<AgeStage, { label: string; hint: string }> = {
  '6-8m': { label: '6–8 meses', hint: 'Bastones grandes (agarre palmar)' },
  '9-11m': { label: '9–11 meses', hint: 'Bastones + trocitos blandos (pinza)' },
  '12m+': { label: '12+ meses', hint: 'Trozos blandos y autonomía progresiva' },
};

export const ALLERGEN_LABELS: Record<AllergenId, string> = {
  huevo: 'Huevo',
  gluten: 'Gluten',
  sesamo: 'Sésamo / Tahini',
  pescado: 'Pescado',
  soja: 'Soja / Tofu',
  moluscos: 'Moluscos',
  frutos_secos: 'Frutos secos (crema)',
  apio: 'Apio',
  lacteos: 'Lácteos',
};

export const DEFAULT_TOLERATED_ALLERGENS: AllergenId[] = [
  'huevo',
  'gluten',
  'sesamo',
  'pescado',
  'soja',
  'frutos_secos',
  'moluscos',
];

export const AISLE_ORDER: ShoppingAisle[] = [
  'fruteria',
  'carniceria_pescaderia',
  'refrigerados',
  'panaderia_cereales',
  'despensa',
  'especias_basicos',
];

export const AISLE_LABELS: Record<ShoppingAisle, string> = {
  fruteria: 'Frutería y verdurería',
  carniceria_pescaderia: 'Carnicería y pescadería',
  refrigerados: 'Refrigerados y huevos',
  panaderia_cereales: 'Panadería, cereales y pasta',
  despensa: 'Despensa y legumbres',
  especias_basicos: 'Básicos de despensa y especias',
};

export const BATCH_PAIRS: Array<{ group: string; cookDay: DayKey; repeatDay: DayKey; label: string }> = [
  { group: '1', cookDay: 'lunes', repeatDay: 'miercoles', label: 'Lote 1 (L+X)' },
  { group: '2', cookDay: 'martes', repeatDay: 'jueves', label: 'Lote 2 (M+J)' },
  { group: '3', cookDay: 'viernes', repeatDay: 'domingo', label: 'Lote 3 (V+D)' },
];
