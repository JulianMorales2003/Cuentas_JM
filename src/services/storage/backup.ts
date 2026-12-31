import type { AppData } from '../../domain/types.ts'
import { markBackupSaved } from './localStorageRepository.ts'

export function downloadBackup(data: AppData) {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'Cuentas JM',
    ...data,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `cuentas-jm-respaldo-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
  markBackupSaved()
}
