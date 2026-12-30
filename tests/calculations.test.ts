import { describe, expect, it } from 'vitest'
import { cashBalance, settlement, summarize } from '../src/domain/calculations.ts'
import { emptyData, type Expense } from '../src/domain/types.ts'

const expense = (over: Partial<Expense>): Expense => ({
  id: 'x', date: '2026-02-01', person: 'WILO', scope: 'casa', method: 'efectivo', category: 'Carne', amount: 100, ...over,
})

describe('cálculos', () => {
  const expenses = [expense({ amount: 300 }), expense({ person: 'INGRID', method: 'credito', amount: 100 })]

  it('resume por persona', () => {
    expect(summarize(expenses, 'casa')[0]).toMatchObject({ values: { WILO: 300, INGRID: 100 }, total: 400 })
  })
  it('reparte la casa 50/50', () => {
    expect(settlement(expenses)).toMatchObject({ half: 200, difference: 100, debtor: 'INGRID' })
  })
  it('arrastra el saldo en efectivo entre meses', () => {
    const data = { ...emptyData, expenses, cashIns: [{ id: 'c', date: '2026-01-05', person: 'WILO' as const, amount: 1000 }] }
    expect(cashBalance(data, 'WILO', '2026-02')).toEqual({ previous: 1000, received: 0, spent: 300, balance: 700 })
  })
})
