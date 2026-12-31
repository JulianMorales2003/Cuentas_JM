import { describe, expect, it } from 'vitest'
import {
  cashBalance,
  creditCardMonthBalance,
  savingsMonthBalance,
  settlement,
  summarize,
} from '../src/domain/calculations.ts'
import { emptyData, type Expense, type SavingsMovement } from '../src/domain/types.ts'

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

describe('años siguientes', () => {
  it('el saldo pasa de un año a otro sin crear nada a mano', () => {
    const data = { ...emptyData, cashIns: [{ id: 'c', date: '2026-12-31', person: 'WILO' as const, amount: 500 }] }
    expect(cashBalance(data, 'WILO', '2027-01').previous).toBe(500)
    expect(cashBalance(data, 'WILO', '2035-06').balance).toBe(500)
  })

  it('un mes sin movimientos conserva el saldo anterior en ahorros y tarjeta', () => {
    const savings: SavingsMovement[] = [
      { id: 's0', accountName: 'Cuenta Caja Social', date: '2026-01-01', income: 0, withdrawal: 0, balance: 1000, concept: 'Inicial', sourceRow: 4 },
      { id: 's1', accountName: 'Cuenta Caja Social', date: '2026-12-10', income: 500, withdrawal: -200, balance: 1300, concept: 'Mov dic', sourceRow: 5 },
    ]
    const dic = savingsMonthBalance(savings, '2026-12')
    expect(dic.previous).toBe(1000)
    expect(dic.balance).toBe(1300)

    const ene27 = savingsMonthBalance(savings, '2027-01')
    expect(ene27.previous).toBe(1300)
    expect(ene27.income).toBe(0)
    expect(ene27.balance).toBe(1300)

    const tcExpenses = [expense({ date: '2026-12-15', person: 'INGRID', method: 'credito', amount: 74538 })]
    const tcEne27 = creditCardMonthBalance(tcExpenses, [], '2027-01', 'INGRID')
    expect(tcEne27.previous).toBe(74538 - 503360)
    expect(tcEne27.balance).toBe(74538 - 503360)
  })
})
