import { useApp } from '../../app/AppContext.tsx'
import { PEOPLE } from '../../domain/types.ts'

export function ProfileSelect() {
  const { setProfile } = useApp()
  return (
    <div className="profile-screen">
      <h1>Cuentas JM</h1>
      <p className="muted">¿Quién eres?</p>
      <div className="profile-options">
        {PEOPLE.map((p) => (
          <button key={p} className={`profile-card theme-${p.toLowerCase()}`} onClick={() => setProfile(p)}>
            <span className="avatar">{p[0]}</span>
            {p}
          </button>
        ))}
      </div>
    </div>
  )
}
