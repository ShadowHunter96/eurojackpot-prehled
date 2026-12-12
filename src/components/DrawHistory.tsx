import { useEffect, useRef } from 'react'
import type { Draw } from '../types'
import { NumberBall } from './NumberBall'

type DrawHistoryProps = {
  draws: Draw[]
  loading: boolean
  loadingMore: boolean
  hasNextPage: boolean
  syncing: boolean
  onLoadMore: () => void
  onSync?: () => void
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('cs-CZ', { day: 'numeric', month: 'short', year: 'numeric' })
    .format(new Date(`${value}T12:00:00`))
}

export function DrawHistory({
  draws,
  loading,
  loadingMore,
  hasNextPage,
  syncing,
  onLoadMore,
  onSync,
}: DrawHistoryProps) {
  const sentinel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = sentinel.current
    if (!node || !hasNextPage) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) onLoadMore()
    }, { rootMargin: '320px' })
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasNextPage, onLoadMore])

  if (loading && draws.length === 0) {
    return <div className="empty-state"><span className="loader" /> Načítám archiv losování…</div>
  }

  if (draws.length === 0) {
    return (
      <div className="empty-state history-empty">
        <span className="empty-icon">◷</span>
        <strong>Zatím tu nejsou žádná losování.</strong>
        {onSync && (
          <>
            <span>Načti oficiální výsledky a archiv se naplní.</span>
            <button className="button button-primary" onClick={onSync} disabled={syncing}>
              {syncing ? 'Načítám…' : 'Načíst archiv'}
            </button>
          </>
        )}
      </div>
    )
  }

  return (
    <>
      <div className="history-grid">
        {draws.map((draw, index) => (
          <article className="history-card" key={draw.id}>
            <div className="history-card-top">
              <span className="history-card-date">{formatDate(draw.drawDate)}</span>
              <span className="history-card-id">#{draw.id}</span>
            </div>
            <div className="history-numbers" aria-label={`Hlavní čísla ${draw.mainNumbers.join(', ')}; Euro čísla ${draw.euroNumbers.join(', ')}`}>
              {draw.mainNumbers.map((number) => <NumberBall key={`m-${number}`} value={number} size="small" />)}
              <span className="number-separator" />
              {draw.euroNumbers.map((number) => <NumberBall key={`e-${number}`} value={number} variant="euro" size="small" />)}
            </div>
            <div className="history-card-bottom">
              <span>{draw.name.split(',')[0]}</span>
              <span>{index === 0 ? 'Nejnovější' : `${draw.topTiers[0]?.czechWinners ?? '—'} výherců v ČR · 1. pořadí`}</span>
            </div>
          </article>
        ))}
      </div>
      <div className="history-load-area" ref={sentinel}>
        {loadingMore ? <span className="loader" /> : hasNextPage ? (
          <button className="button button-outline" onClick={onLoadMore}>Načíst další tahy</button>
        ) : (
          <span className="end-of-history">Zobrazen celý uložený archiv · {draws.length} tahů</span>
        )}
      </div>
    </>
  )
}
