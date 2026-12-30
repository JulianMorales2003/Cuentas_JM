import { describe, expect, it } from 'vitest'
import { importSheets, type Cell } from '../src/services/excel/importWorkbook.ts'

/** Fila de la hoja: etiqueta en G (6) con días desde H, y en AO (40) con días desde AP. */
function row(label: string, wilo: Cell[] = [], ingrid: Cell[] = [], month = ''): Cell[] {
  const cells: Cell[] = Array(72).fill(null)
  cells[1] = month
  cells[6] = label
  cells[40] = label
  wilo.forEach((v, i) => (cells[7 + i] = v))
  ingrid.forEach((v, i) => (cells[41 + i] = v))
  return cells
}

describe('importSheets (datos inventados)', () => {
  const data = importSheets([
    {
      sheet: '2026',
      data: [
        row('CASA', [], [], 'ENERO'),
        row('Concepto'),
        row('Efectivo'),
        row('Carne', [100, 200], [50]),
        row('TOTAL EFECTIVO', [100, 200], [50]),
        row('Tarjeta Credito '),
        row('Netflix', [], [20]),
        // Día 2: 700 arrastrados (1000 - 300 gastados) + 500 nuevos
        row('RETIRO O $ EN EFECTIVO', [1000, 1400], []),
      ],
    },
  ])

  it('separa personas, medios de pago y omite totales', () => {
    expect(data.expenses.map((e) => [e.person, e.method, e.category, e.date, e.amount])).toEqual([
      ['WILO', 'efectivo', 'Carne', '2026-01-01', 100],
      ['WILO', 'efectivo', 'Carne', '2026-01-02', 200],
      ['INGRID', 'efectivo', 'Carne', '2026-01-01', 50],
      ['INGRID', 'credito', 'Netflix', '2026-01-01', 20],
    ])
  })
  it('solo toma como retiro el dinero nuevo', () => {
    expect(data.cashIns.map((c) => c.amount)).toEqual([1000, 500])
  })
})
