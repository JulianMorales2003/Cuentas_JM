import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { emptyData, type AppData, type Person } from '../domain/types.ts'
import { localStorageRepository as repository } from '../services/storage/localStorageRepository.ts'
import { currentMonth } from '../utils/dates.ts'

interface AppState {
  data: AppData
  loading: boolean
  error: string | null
  profile: Person | null
  month: string
  setProfile: (p: Person | null) => void
  setMonth: (m: string) => void
  update: (fn: (d: AppData) => AppData) => void
}

const Context = createContext<AppState | null>(null)
const PROFILE_KEY = 'cuentas-jm/perfil'

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(emptyData)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [month, setMonth] = useState(currentMonth)
  const [profile, setProfileState] = useState<Person | null>(() => {
    const saved = sessionStorage.getItem(PROFILE_KEY)
    return saved === 'WILO' || saved === 'INGRID' ? saved : null
  })

  useEffect(() => {
    repository
      .load()
      .then((d) => {
        setData(d)
        setLoading(false)
      })
      // Si los datos guardados no se pueden leer, no se habilita la edición para no sobrescribirlos.
      .catch(() => setError('No se pudieron leer los datos guardados en este navegador.'))
  }, [])

  useEffect(() => repository.subscribe(setData), [])

  // Pide al navegador que no borre los datos por falta de espacio o de uso.
  useEffect(() => {
    void navigator.storage?.persist?.()
  }, [])

  const update = useCallback((fn: (d: AppData) => AppData) => {
    setData((prev) => {
      const next = fn(prev)
      repository.save(next).then(
        () => setError(null),
        () => setError('No se pudo guardar. Descarga un respaldo desde "Datos".'),
      )
      return next
    })
  }, [])

  const setProfile = useCallback((p: Person | null) => {
    if (p) sessionStorage.setItem(PROFILE_KEY, p)
    else sessionStorage.removeItem(PROFILE_KEY)
    setProfileState(p)
  }, [])

  return (
    <Context.Provider value={{ data, loading, error, profile, month, setProfile, setMonth, update }}>
      {error && <div className="alert">{error}</div>}
      {children}
    </Context.Provider>
  )
}

export function useApp(): AppState {
  const ctx = useContext(Context)
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider')
  return ctx
}
