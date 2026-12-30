import type { Method, Scope } from '../domain/types.ts'

export const METHOD_LABELS: Record<Method, string> = {
  efectivo: 'Efectivo',
  debito: 'Tarjeta débito',
  credito: 'Tarjeta crédito',
}

export const CATEGORIES: Record<Scope, Record<Method, string[]>> = {
  casa: {
    efectivo: ['Carne', 'Fruta / Verdura', 'Galguerías', 'Mercado', 'Comida', 'Transportes/Recarga sitp Juli', 'Mesada Juli', 'Vigilancia / Administración', 'Varios', 'Alcancía'],
    debito: ['Carne', 'Fruta / Verdura', 'Galguerías', 'Mercado', 'Comida', 'Varios', 'Gas', 'Luz', 'Agua', 'Vigilancia / Administración', 'Mesada Juli'],
    credito: ['Netflix', 'Mercado', 'Comida', 'Teléfono', 'Celular Juli', 'Varios'],
  },
  personal: {
    efectivo: ['Comida', 'Moto', 'Recarga sitp', 'Varios'],
    debito: ['Comida', 'Moto', 'Varios'],
    credito: ['Comida', 'Varios', 'Celular'],
  },
}
