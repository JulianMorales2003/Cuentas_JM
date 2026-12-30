import { formatMoney } from '../../utils/money.ts'

export function StatCard({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="card stat">
      <span className="stat-label">{label}</span>
      <span className={`stat-value ${value < 0 ? 'negative' : ''}`}>{formatMoney(value)}</span>
      {hint && <span className="muted">{hint}</span>}
    </div>
  )
}
