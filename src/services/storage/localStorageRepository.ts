import { emptyData, type AppData } from '../../domain/types.ts'
import type { DataRepository } from './repository.ts'
import { parseBackup } from './backup.ts'

const KEY = 'cuentas-jm/datos'

export const localStorageRepository: DataRepository = {
  async load(): Promise<AppData> {
    const raw = localStorage.getItem(KEY)
    return raw ? parseBackup(raw) : emptyData
  },
  async save(data) {
    localStorage.setItem(KEY, JSON.stringify(data))
  },
}
