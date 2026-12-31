import type { CustomCategory, Method, Scope } from '../domain/types.ts'

export const ICON_OPTIONS = [
  '🏷️', '🛒', '🍽️', '🥩', '🍎', '🍪', '🚌', '🎒', '🏢', '🐷',
  '🔥', '💡', '💧', '📞', '📱', '🎬', '📦', '🏍️', '⛽', '💊',
  '🏥', '🐾', '🎁', '👕', '🧹', '🛠️', '☕', '🚕', '✈️', '📚',
]

export const METHOD_LABELS: Record<Method, string> = {
  efectivo: 'Efectivo',
  debito: 'Débito',
  credito: 'Crédito',
}

export const CREDIT_CARDS = ['2145', '8368'] as const

export interface CategoryMeta {
  name: string
  icon: string
}

export const QUICK_CATEGORIES: Record<Scope, CategoryMeta[]> = {
  casa: [
    { name: 'Mercado', icon: '🛒' },
    { name: 'Comida', icon: '🍽️' },
    { name: 'Carne', icon: '🥩' },
    { name: 'Fruta / Verdura', icon: '🍎' },
    { name: 'Galguerías', icon: '🍪' },
    { name: 'Transportes/Recarga sitp Juli', icon: '🚌' },
    { name: 'Mesada Juli', icon: '🎒' },
    { name: 'Vigilancia / Administración', icon: '🏢' },
    { name: 'Alcancía', icon: '🐷' },
    { name: 'Gas', icon: '🔥' },
    { name: 'Luz', icon: '💡' },
    { name: 'Agua', icon: '💧' },
    { name: 'Teléfono', icon: '📞' },
    { name: 'Celular Juli', icon: '📱' },
    { name: 'Netflix', icon: '🎬' },
    { name: 'Varios', icon: '📦' },
  ],
  personal: [
    { name: 'Comida', icon: '🍽️' },
    { name: 'Moto', icon: '🏍️' },
    { name: 'Recarga sitp', icon: '🚌' },
    { name: 'Varios', icon: '📦' },
  ],
}

export const CATEGORIES: Record<Scope, Record<Method, string[]>> = {
  casa: {
    efectivo: QUICK_CATEGORIES.casa.map((c) => c.name),
    debito: QUICK_CATEGORIES.casa.map((c) => c.name),
    credito: QUICK_CATEGORIES.casa.map((c) => c.name),
  },
  personal: {
    efectivo: QUICK_CATEGORIES.personal.map((c) => c.name),
    debito: QUICK_CATEGORIES.personal.map((c) => c.name),
    credito: QUICK_CATEGORIES.personal.map((c) => c.name),
  },
}

const CATEGORY_ALIASES: Record<string, string> = {
  Carnes: 'Carne',
  'Fruta / Verduras': 'Fruta / Verdura',
  Vigilancia: 'Vigilancia / Administración',
  Administración: 'Vigilancia / Administración',
  'Telefono e internet': 'Teléfono',
  'Teléfono e internet': 'Teléfono',
  Transportes: 'Transportes/Recarga sitp Juli',
  'Recarga sitp Juli': 'Transportes/Recarga sitp Juli',
}

export function normalizeCategory(raw: string): string {
  const trimmed = raw.replace(/\s+/g, ' ').trim()
  return CATEGORY_ALIASES[trimmed] ?? trimmed
}

export function getCategoryIcon(category: string, customCategories: CustomCategory[] = []): string {
  const norm = normalizeCategory(category)
  const custom = customCategories.find((c) => c.name.toLowerCase() === norm.toLowerCase())
  if (custom) return custom.icon
  const found =
    QUICK_CATEGORIES.casa.find((c) => c.name === norm) ??
    QUICK_CATEGORIES.personal.find((c) => c.name === norm)
  return found?.icon ?? '🧾'
}
