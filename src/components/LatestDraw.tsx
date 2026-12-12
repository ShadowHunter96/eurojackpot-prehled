import type { Draw } from '../types'
import { NumberBall } from './NumberBall'

type LatestDrawProps = {
  draw?: Draw
  loading: boolean
  syncing: boolean
  onSync?: () => void
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('cs-CZ', { dateStyle: 'long' }).format(new Date(`${value}T12:00:00`))
}

export function LatestDraw({ draw, loading, syncing, onSync }: LatestDrawProps) {
  if (loading && !draw) {
    return <div className="empty-state"><span className="loader" /> Načítám poslední výsledek…</div>
  }

  if (!draw) {
    return (
      <div className="empty-state latest-empty">
        <span className="empty-icon">↻</span>
        <strong>Archiv zatím nemá žádné výsledky.</strong>
        {onSync && (
          <>
            <span>Jedním kliknutím načti dostupné tahy z Allwynu.</span>
            <button className="button button-primary" onClick={onSync} disabled={syncing}>
              {syncing ? 'Načítám…' : 'Načíst první výsledky'}
            </button>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="latest-content">
      <div className="draw-meta">
        <span className="draw-date">{formatDate(draw.drawDate)}</span>
        <span className="draw-tag">Tah #{draw.id}</span>
      </div>
      <div className="latest-number-row" aria-label="Vylosovaná čísla">
        {draw.mainNumbers.map((number) => <NumberBall key={`main-${number}`} value={number} size="large" />)}
        <span className="number-separator" aria-hidden="true" />
        {draw.euroNumbers.map((number) => <NumberBall key={`euro-${number}`} value={number} variant="euro" size="large" />)}
      </div>
      <div className="tier-summary">
        <div className="tier-summary-heading">
          <span>Pořadí</span>
          <span>Výherci ve světě</span>
          <span>V ČR</span>
        </div>
        {draw.topTiers.map((tier, index) => (
          <div className="tier-row" key={tier.label}>
            <span className="tier-rank-cell">
              <span className="tier-rank">{String(index + 1).padStart(2, '0')}</span>
              <strong>{tier.label}</strong>
            </span>
            <span className="tier-country" title={tier.internationalWinners || 'Bez výherců v tomto pořadí'}>
              {tier.internationalWinners || '—'}
            </span>
            <span className={`tier-winners ${tier.czechWinners ? 'has-winners' : ''}`}>
              {tier.czechWinners === null ? '—' : tier.czechWinners}
            </span>
          </div>
        ))}
      </div>
      <p className="tier-note">České počty vycházejí z lokální výherní tabulky Allwynu; „—“ znamená, že údaj nebyl zveřejněn.</p>
    </div>
  )
}
