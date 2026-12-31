import { useMemo } from 'react'
import { useApp } from '../../app/AppContext.tsx'
import { cashBalance, savingsMonthBalance } from '../../domain/calculations.ts'
import { downloadBackup } from '../../services/storage/backup.ts'
import { lastBackupDate } from '../../services/storage/localStorageRepository.ts'
import { formatMoney } from '../../utils/money.ts'

export function MorePage() {
  const { data, user, signOut } = useApp()

  const liveCarryovers = useMemo(() => {
    const wilo2027 = cashBalance(data, 'WILO', '2027-01').previous
    const ingrid2027 = cashBalance(data, 'INGRID', '2027-01').previous
    const savings2027 = savingsMonthBalance(data.savings, '2027-01').previous
    const fixedPendientes = data.carryovers.filter((c) => c.section === 'pendiente')
    return [
      {
        id: 'live-cash-wilo',
        label: 'Efectivo inicial Wilo (cierre dic 2026 → ene 2027)',
        amount: wilo2027,
        note: 'Calculado automáticamente desde retiros y gastos en efectivo de 2026.',
      },
      {
        id: 'live-cash-ingrid',
        label: 'Efectivo inicial Ingrid (cierre dic 2026 → ene 2027)',
        amount: ingrid2027,
        note: 'Calculado automáticamente desde retiros y gastos en efectivo de 2026.',
      },
      {
        id: 'live-savings-cajasocial',
        label: 'Cuenta Caja Social (cierre dic 2026 → ene 2027)',
        amount: savings2027,
        note: 'Calculado automáticamente desde Juli 2026.',
      },
      ...fixedPendientes,
    ]
  }, [data])
  const arriendoRows = useMemo(
    () => data.carryovers.filter((c) => c.section === 'arriendo'),
    [data.carryovers],
  )

  return (
    <div className="ov-page">
      <div className="bento-bottom">
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="section-label" style={{ margin: 0 }}>
            Saldos y pendientes arrastrados a 2027 (cierre 2026)
          </div>
          {liveCarryovers.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              Sin saldos cargados todavía.
            </p>
          ) : (
            liveCarryovers.map((item) => (
              <div key={item.id} className="detail-entry" style={{ flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>{item.label}</span>
                  <strong style={{ whiteSpace: 'nowrap' }}>
                    {item.amount !== null ? formatMoney(Math.round(item.amount)) : '—'}
                  </strong>
                </div>
                {item.note && <div className="muted" style={{ fontSize: '0.76rem' }}>{item.note}</div>}
                {'warning' in item && item.warning && <div className="detail-warning">⚠️ {item.warning}</div>}
              </div>
            ))
          )}
        </section>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="section-label" style={{ margin: 0 }}>
              Respaldo de datos (solo descarga)
            </div>
            <p className="muted" style={{ margin: 0 }}>
              Descarga una copia completa en JSON con todos tus gastos, categorías, ahorros, préstamos y saldos.
              {lastBackupDate() ? ` Último respaldo: ${lastBackupDate()}.` : ''}
            </p>
            <button type="button" className="save-btn" onClick={() => downloadBackup(data)}>
              ⬇️ Descargar respaldo completo
            </button>
          </section>

          <section className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Sesión activa</div>
              <div className="muted" style={{ fontSize: '0.8rem' }}>
                {user?.email ?? 'Sin sesión'}
              </div>
            </div>
            <button type="button" className="mini-btn danger" style={{ padding: '8px 14px', fontSize: '0.85rem' }} onClick={() => void signOut()}>
              Cerrar sesión
            </button>
          </section>
        </div>
      </div>

      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="section-label" style={{ margin: 0 }}>
          Arriendo y Subsidio 2026
        </div>
        {arriendoRows.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            Sin registros de arriendo.
          </p>
        ) : (
          arriendoRows.map((row) => (
            <div key={row.id} className="detail-entry" style={{ flexDirection: 'column', gap: 4 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>{row.label}</span>
                <strong style={{ whiteSpace: 'nowrap' }}>
                  {row.amount !== null ? formatMoney(row.amount) : '—'}
                </strong>
              </div>
              {row.note && <div className="detail-note">📝 {row.note}</div>}
              {row.warning && <div className="detail-warning">⚠️ {row.warning}</div>}
            </div>
          ))
        )}
      </section>
    </div>
  )
}
