const formatter = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 })

export const formatNumber = (n: number) => formatter.format(n)
export const formatMoney = (n: number) => (n < 0 ? `-$ ${formatter.format(-n)}` : `$ ${formatter.format(n)}`)

/**
 * Acepta sumas y restas como en Excel: "11900+5300" o "=11.900 + 5.300".
 * El punto separa miles y la coma decimales. Devuelve null si el texto no es válido.
 */
export function parseAmount(text: string): number | null {
  const clean = text.replace(/[\s$=]/g, '')
  const number = String.raw`(\d{1,3}(\.\d{3})+|\d+)(,\d+)?`
  if (!new RegExp(`^[+-]?${number}([+-]${number})*$`).test(clean)) return null
  const terms = clean.replace(/\./g, '').replace(/,/g, '.').match(/[+-]?[\d.]+/g)!
  return Math.round(terms.reduce((total, t) => total + Number(t), 0) * 100) / 100
}
