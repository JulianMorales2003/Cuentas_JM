import { describe, expect, it } from 'vitest'
import { parseAmount } from '../src/utils/money.ts'

describe('parseAmount', () => {
  it('suma como en Excel', () => {
    expect(parseAmount('=11900+5300')).toBe(17200)
    expect(parseAmount('11.900 - 900')).toBe(11000)
    expect(parseAmount('333,5')).toBe(333.5)
    expect(parseAmount('-27800')).toBe(-27800)
  })
  it('rechaza texto y formatos ambiguos', () => {
    for (const bad of ['', 'abc', '10+', '12.5', '2*3']) expect(parseAmount(bad)).toBeNull()
  })
})
