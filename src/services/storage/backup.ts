import type { AppData } from '../../domain/types.ts'

export function parseBackup(text: string): AppData {
  const data = JSON.parse(text) as AppData
  const lists = [data?.expenses, data?.cashIns, data?.bank, data?.loans]
  if (data?.version !== 1 || !lists.every(Array.isArray)) throw new Error('El archivo no es un respaldo válido')
  return data
}
