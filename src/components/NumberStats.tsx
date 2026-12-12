import { useEffect, useState } from 'react'
import { getStats } from '../api'
import type { NumberFrequency, Stats } from '../types'
import { NumberBall } from './NumberBall'

const windows = [
  { value: 0, label: 'Všechna' },
  { value: 10, label: '10 tahů' },
  { value: 25, label: '25 tahů' },
  { value: 50, label: '50 tahů' },
  { value: 100, label: '100 tahů' },
]

function FrequencyColumn({
  title,
  numbers,
  variant,
  mode,
}: {
  title: string
  numbers: NumberFrequency[]
  variant: 'main' | 'euro'
  mode: 'top' | 'low'
}) {
  const sorted = mode === 'top'
    ? numbers.slice(0, 6)
    : [...numbers].sort((a, b) => a.count - b.count || a.number - b.number).slice(0, 6)
  const maxCount = Math.max(...numbers.map((item) => item.count), 1)

  return (
    <div className="frequency-column">
      <div className="frequency-title">
        <span className={`frequency-dot ${mode === 'low' ? 'frequency-dot-low' : ''}`} />
        <strong>{title}</strong>
      </div>
      <div className="frequency-list">
        {sorted.map((item, index) => (
          <div className="frequency-row" key={item.number}>
            <span className="frequency-rank">{String(index + 1).padStart(2, '0')}</span>
            <NumberBall value={item.number} variant={variant} size="small" />
            <span className="frequency-track">
              <span style={{ width: `${item.count ? Math.max(4, (item.count / maxCount) * 100) : 0}%` }} />
            </span>
            <strong className="frequency-count">{item.count}</strong>
          </div>
        ))}
      </div>
    </div>
  )
}

export function NumberStats({ drawCount }: { drawCount: number }) {
  const [windowSize, setWindowSize] = useState(0)
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getStats(windowSize)
      .then((result) => {
        if (!cancelled) setStats(result)
      })
      .catch((loadError: unknown) => {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Statistiku se nepodařilo načíst.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [windowSize, drawCount])

  return (
    <div className="stats-content">
      <div className="stats-toolbar">
        <span>Rozsah analýzy</span>
        <select
          value={windowSize}
          onChange={(event) => {
            setLoading(true)
            setError('')
            setWindowSize(Number(event.target.value))
          }}
          aria-label="Rozsah statistiky"
        >
          {windows.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </div>
      {error ? <div className="inline-error">{error}</div> : loading && !stats ? (
        <div className="empty-state compact-empty"><span className="loader" /> Počítám četnosti…</div>
      ) : stats && stats.drawsAnalyzed > 0 ? (
        <>
          <p className="stats-caption">
            Četnost v {stats.drawsAnalyzed} {stats.drawsAnalyzed === 1 ? 'losování' : 'losováních'}.
            Nejčastější neznamená pravděpodobnější v příštím tahu.
          </p>
          <div className="frequency-grid">
            <FrequencyColumn title="Hlavní · nejčastější" numbers={stats.mainNumbers} variant="main" mode="top" />
            <FrequencyColumn title="Euro · nejčastější" numbers={stats.euroNumbers} variant="euro" mode="top" />
            <FrequencyColumn title="Hlavní · nejméně častá" numbers={stats.mainNumbers} variant="main" mode="low" />
            <FrequencyColumn title="Euro · nejméně častá" numbers={stats.euroNumbers} variant="euro" mode="low" />
          </div>
        </>
      ) : (
        <div className="empty-state compact-empty">Po prvním načtení výsledků se zde zobrazí četnost čísel.</div>
      )}
      <div className="stats-legend"><span>Počet výskytů v archivovaných tazích</span><span>Zdroj dat: archiv</span></div>
    </div>
  )
}
