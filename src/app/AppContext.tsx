import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import {
  emptyData,
  type AppData,
  type CustomCategory,
  type Expense,
  type Person,
  type SavingsMovement,
} from '../domain/types.ts'
import {
  loadPrefs,
  savePrefs,
  type UserPrefs,
} from '../services/storage/localStorageRepository.ts'
import {
  flushPendingOps,
  getPendingOps,
  loadAllFromSupabase,
  migrateLegacyLocalData,
  remoteDeleteExpense,
  remoteDeleteSavings,
  remoteUpsertCategory,
  remoteUpsertExpense,
  remoteUpsertSavings,
  subscribeRealtime,
} from '../services/storage/supabaseRepository.ts'
import { isSupabaseConfigured, supabase } from '../services/supabase/client.ts'
import { currentMonth } from '../utils/dates.ts'

function initialAppMonth() {
  const cur = currentMonth()
  return cur < '2027-01' ? '2027-01' : cur
}

const THEME_KEY = 'cuentas-jm/theme'

export type ThemeMode = 'light' | 'dark'

function initialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    return saved === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

interface AppState {
  data: AppData
  loading: boolean
  authLoading: boolean
  session: Session | null
  user: User | null
  isOnline: boolean
  pendingCount: number
  error: string | null
  profile: Person | null
  month: string
  theme: ThemeMode
  prefs: UserPrefs
  toggleTheme: () => void
  signIn: (email: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
  setProfile: (p: Person | null) => void
  setMonth: (m: string) => void
  updatePrefs: (p: Partial<UserPrefs>) => void
  upsertExpense: (expense: Expense) => void
  deleteExpense: (id: string) => void
  addCategory: (cat: CustomCategory) => void
  addSavingsMovement: (mov: SavingsMovement) => void
  deleteSavingsMovement: (id: string) => void
  refresh: () => Promise<void>
}

const Context = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(emptyData)
  const [loading, setLoading] = useState(true)
  const [authLoading, setAuthLoading] = useState(true)
  const [session, setSession] = useState<Session | null>(null)
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true))
  const [pendingCount, setPendingCount] = useState(() => getPendingOps().length)
  const [error, setError] = useState<string | null>(null)
  const [month, setMonth] = useState(initialAppMonth)
  const [theme, setTheme] = useState<ThemeMode>(initialTheme)
  const [prefs, setPrefsState] = useState<UserPrefs>(loadPrefs)
  const [profile, setProfileState] = useState<Person | null>(() => loadPrefs().lastPerson)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      // ignore
    }
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }, [])

  const refresh = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      return
    }
    try {
      const next = await loadAllFromSupabase()
      setData(next)
      setError(null)
    } catch {
      setError('No se pudieron cargar los datos desde Supabase. Se muestra la copia local.')
    } finally {
      setLoading(false)
    }
  }, [])

  // Monitor auth session
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false)
      setLoading(false)
      return
    }

    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s)
      setAuthLoading(false)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      setAuthLoading(false)
    })

    return () => sub.subscription.unsubscribe()
  }, [])

  // Load, migrate legacy localStorage, flush pending ops, and subscribe to Realtime
  useEffect(() => {
    if (!session) {
      setLoading(false)
      return
    }
    let unsub = () => {}
    const init = async () => {
      setLoading(true)
      await migrateLegacyLocalData(session.user.id)
      await flushPendingOps(session.user.id)
      setPendingCount(getPendingOps().length)
      await refresh()
      unsub = subscribeRealtime(() => {
        void refresh()
      })
    }
    void init()
    return () => unsub()
  }, [session, refresh])

  // Online/offline listeners
  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true)
      if (session) {
        await flushPendingOps(session.user.id)
        setPendingCount(getPendingOps().length)
        await refresh()
      }
    }
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [session, refresh])

  const signIn = useCallback(async (email: string, password: string): Promise<string | null> => {
    if (!supabase) return 'Supabase no está configurado todavía (.env.local).'
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (err) return 'Correo o contraseña incorrectos.'
    return null
  }, [])

  const signOut = useCallback(async () => {
    if (!supabase) return
    await supabase.auth.signOut()
    setData(emptyData)
  }, [])

  const upsertExpense = useCallback(
    (expense: Expense) => {
      setData((prev) => {
        const exists = prev.expenses.some((x) => x.id === expense.id)
        const expenses = exists
          ? prev.expenses.map((x) => (x.id === expense.id ? expense : x))
          : [expense, ...prev.expenses]
        return { ...prev, expenses }
      })
      void remoteUpsertExpense(expense, session?.user.id).then((synced) => {
        setPendingCount(getPendingOps().length)
        if (!synced) setError('Sin internet: el gasto quedó guardado localmente y se enviará al reconectar.')
        else setError(null)
      })
    },
    [session],
  )

  const deleteExpense = useCallback((id: string) => {
    setData((prev) => ({ ...prev, expenses: prev.expenses.filter((x) => x.id !== id) }))
    void remoteDeleteExpense(id).then(() => {
      setPendingCount(getPendingOps().length)
    })
  }, [])

  const addCategory = useCallback((cat: CustomCategory) => {
    setData((prev) => {
      const exists = prev.categories.some((c) => c.scope === cat.scope && c.name === cat.name)
      return exists ? prev : { ...prev, categories: [...prev.categories, cat] }
    })
    void remoteUpsertCategory(cat).then(() => {
      setPendingCount(getPendingOps().length)
    })
  }, [])

  const addSavingsMovement = useCallback((mov: SavingsMovement) => {
    setData((prev) => {
      const exists = prev.savings.some((s) => s.id === mov.id)
      const savings = exists
        ? prev.savings.map((s) => (s.id === mov.id ? mov : s))
        : [...prev.savings, mov]
      return { ...prev, savings }
    })
    void remoteUpsertSavings(mov).then(() => {
      setPendingCount(getPendingOps().length)
    })
  }, [])

  const deleteSavingsMovement = useCallback((id: string) => {
    setData((prev) => ({ ...prev, savings: prev.savings.filter((s) => s.id !== id) }))
    void remoteDeleteSavings(id).then(() => {
      setPendingCount(getPendingOps().length)
    })
  }, [])

  const updatePrefs = useCallback((p: Partial<UserPrefs>) => {
    const next = savePrefs(p)
    setPrefsState(next)
    if (p.lastPerson) setProfileState(p.lastPerson)
  }, [])

  const setProfile = useCallback(
    (p: Person | null) => {
      setProfileState(p)
      if (p) updatePrefs({ lastPerson: p })
    },
    [updatePrefs],
  )

  return (
    <Context.Provider
      value={{
        data,
        loading,
        authLoading,
        session,
        user: session?.user ?? null,
        isOnline,
        pendingCount,
        error,
        profile,
        month,
        theme,
        prefs,
        toggleTheme,
        signIn,
        signOut,
        setProfile,
        setMonth,
        updatePrefs,
        upsertExpense,
        deleteExpense,
        addCategory,
        addSavingsMovement,
        deleteSavingsMovement,
        refresh,
      }}
    >
      {!isOnline && (
        <div className="offline-banner" role="status">
          📡 Sin internet. Lo que escribas se guarda aquí y se sincroniza al volver la conexión.
        </div>
      )}
      {isOnline && pendingCount > 0 && (
        <div className="offline-banner" role="status">
          🔄 Sincronizando {pendingCount} cambio(s) pendiente(s)...
        </div>
      )}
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
