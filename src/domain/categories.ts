import { CATEGORIES } from '../config/categories.ts'
import type { AppData, Method, Scope } from './types.ts'

const key = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()

/** Conceptos fijos más los creados por el usuario. */
export function categoriesFor(data: AppData, scope: Scope, method: Method): string[] {
  const custom = (data.categories ?? []).filter((c) => c.scope === scope)
  return [...CATEGORIES[scope][method], ...custom.map((c) => c.name)]
}

/** Devuelve el concepto existente si ya hay uno igual (sin distinguir mayúsculas ni tildes). */
export function addCategory(
  data: AppData,
  scope: Scope,
  method: Method,
  name: string,
  icon = '🏷️',
): { data: AppData; name: string } {
  const clean = name.replace(/\s+/g, ' ').trim()
  const existing = categoriesFor(data, scope, method).find((c) => key(c) === key(clean))
  if (!clean || existing) return { data, name: existing ?? '' }
  const id = `cat-${scope}-${key(clean).replace(/[^a-z0-9]+/g, '-')}`
  return {
    data: { ...data, categories: [...(data.categories ?? []), { id, scope, name: clean, icon }] },
    name: clean,
  }
}

export function removeCategory(data: AppData, scope: Scope, _method: Method, name: string): AppData {
  const categories = (data.categories ?? []).filter((c) => !(c.scope === scope && c.name === name))
  return { ...data, categories }
}
