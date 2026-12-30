import { emptyData, type AppData } from '../../domain/types.ts'
import type { DataRepository } from './repository.ts'
import { parseBackup } from './backup.ts'

const KEY = 'cuentas-jm/datos'
const PREVIOUS_KEY = 'cuentas-jm/datos-anteriores'
const BACKUP_DATE_KEY = 'cuentas-jm/ultimo-respaldo'

/** Copia de seguridad interna que se toma antes de reemplazar todos los datos. */
export const snapshot = {
  save: (data: AppData) => localStorage.setItem(PREVIOUS_KEY, JSON.stringify(data)),
  load: () => {
    const raw = localStorage.getItem(PREVIOUS_KEY)
    return raw ? parseBackup(raw) : null
  },
}

export const backupDate = {
  get: () => localStorage.getItem(BACKUP_DATE_KEY),
  set: (date: string) => localStorage.setItem(BACKUP_DATE_KEY, date),
}

export const localStorageRepository: DataRepository = {
  async load(): Promise<AppData> {
    const raw = localStorage.getItem(KEY)
    return raw ? parseBackup(raw) : emptyData
  },
  async save(data) {
    localStorage.setItem(KEY, JSON.stringify(data))
  },
  subscribe(onChange) {
    const listener = (event: StorageEvent) => {
      if (event.key === KEY && event.newValue) onChange(parseBackup(event.newValue))
    }
    window.addEventListener('storage', listener)
    return () => window.removeEventListener('storage', listener)
  },
}
