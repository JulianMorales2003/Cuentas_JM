import { useState } from 'react'
import { useApp } from '../../app/AppContext.tsx'
import { isSupabaseConfigured } from '../../services/supabase/client.ts'

export function LoginPage() {
  const { signIn } = useApp()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errMsg, setErrMsg] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password) return
    setSubmitting(true)
    setErrMsg(null)
    const err = await signIn(email, password)
    if (err) setErrMsg(err)
    setSubmitting(false)
  }

  return (
    <div className="login-shell">
      <div className="login-card">
        <div className="login-head">
          <span className="login-logo">💰</span>
          <h1>Cuentas JM</h1>
          <p className="muted">Acceso privado para Wilo e Ingrid</p>
        </div>

        {!isSupabaseConfigured ? (
          <div className="detail-warning" style={{ fontSize: '0.86rem', padding: 12 }}>
            Falta configurar las variables <code>VITE_SUPABASE_URL</code> y{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> en <code>.env.local</code> o en Vercel.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="login-form">
            <label className="field-label">
              Correo
              <input
                type="email"
                className="note-input"
                placeholder="tu-correo@ejemplo.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>

            <label className="field-label">
              Contraseña
              <input
                type="password"
                className="note-input"
                placeholder="••••••••"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>

            {errMsg && (
              <div className="alert" style={{ borderRadius: 10, padding: '8px 12px', fontSize: '0.85rem' }}>
                {errMsg}
              </div>
            )}

            <button type="submit" className="save-btn" disabled={submitting}>
              {submitting ? 'Entrando...' : 'Entrar'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
