import { describe, expect, it } from 'vitest'
import { addCategory, categoriesFor, removeCategory } from '../src/domain/categories.ts'
import { emptyData } from '../src/domain/types.ts'

describe('conceptos propios', () => {
  it('crea, evita duplicados y quita', () => {
    const { data } = addCategory(emptyData, 'casa', 'efectivo', '  Mascotas ')
    expect(categoriesFor(data, 'casa', 'efectivo')).toContain('Mascotas')
    expect(addCategory(data, 'casa', 'efectivo', 'mascótas').data).toBe(data)
    expect(categoriesFor(removeCategory(data, 'casa', 'efectivo', 'Mascotas'), 'casa', 'efectivo')).not.toContain('Mascotas')
  })
})
