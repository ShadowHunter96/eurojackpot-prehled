import { useCallback, useEffect, useState } from 'react'
import './App.css'
import { canSync, checkCombination, getDrawPage, syncDraws } from './api'
import type { Draw, DrawPage } from './types'
import { CombinationChecker } from './components/CombinationChecker'
import { DrawHistory } from './components/DrawHistory'
import { LatestDraw } from './components/LatestDraw'
import { NumberStats } from './components/NumberStats'
import { SiteNav } from './site/SiteNav'
import { SitePromo } from './site/SitePromo'

const PAGE_SIZE = 24

function App() {
  const [draws, setDraws] = useState<Draw[]>([])
  const [totalDraws, setTotalDraws] = useState(0)
  const [nextPage, setNextPage] = useState(1)
  const [hasNextPage, setHasNextPage] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState('')
  const [syncMessage, setSyncMessage] = useState('')

  const applyFirstPage = useCallback((result: DrawPage) => {
    setDraws(result.items)
    setTotalDraws(result.total)
    setNextPage(1)
    setHasNextPage(result.hasNext)
  }, [])

  const loadFirstPage = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result: DrawPage = await getDrawPage(0, PAGE_SIZE)
      applyFirstPage(result)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Výsledky se nepodařilo načíst.')
    } finally {
      setLoading(false)
    }
  }, [applyFirstPage])

  useEffect(() => {
    let cancelled = false
    getDrawPage(0, PAGE_SIZE)
      .then((result) => {
        if (!cancelled) applyFirstPage(result)
      })
      .catch((loadError: unknown) => {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Výsledky se nepodařilo načíst.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [applyFirstPage])

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasNextPage) return
    setLoadingMore(true)
    setError('')
    try {
      const result = await getDrawPage(nextPage, PAGE_SIZE)
      setDraws((current) => [...current, ...result.items])
      setTotalDraws(result.total)
      setNextPage(result.page + 1)
      setHasNextPage(result.hasNext)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Další výsledky se nepodařilo načíst.')
    } finally {
      setLoadingMore(false)
    }
  }, [hasNextPage, loadingMore, nextPage])

  const refreshFromAllwyn = async () => {
    setSyncing(true)
    setError('')
    setSyncMessage('')
    try {
      const result = await syncDraws()
      await loadFirstPage()
      setSyncMessage(
        result.insertedDraws > 0
          ? `Přidáno ${result.insertedDraws} nových losování.`
          : `Archiv je aktuální (${result.availableDraws} dostupných losování).`,
      )
    } catch (syncError) {
      setError(syncError instanceof Error ? syncError.message : 'Synchronizace se nezdařila.')
    } finally {
      setSyncing(false)
    }
  }

  const latest = draws[0]

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Eurojackpot Přehled">
          <span className="brand-mark">EJ</span>
          <span>Eurojackpot <strong>přehled</strong></span>
        </a>
        <nav className="topnav" aria-label="Hlavní navigace">
          <a href="#vysledky">Výsledky</a>
          <a href="#statistiky">Statistiky</a>
          <a href="#kontrola">Kontrola kombinace</a>
        </nav>
        {canSync && (
          <button className="button button-outline sync-button" onClick={refreshFromAllwyn} disabled={syncing}>
            <span className={syncing ? 'sync-icon is-spinning' : 'sync-icon'} aria-hidden="true">↻</span>
            {syncing ? 'Načítám výsledky…' : 'Aktualizovat'}
          </button>
        )}
      </header>

      <div className="promo-layout">
      <main id="home">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow"><span className="live-dot" /> Přehled losování Eurojackpotu</p>
            <h1>Čísla bez <span>náhody v datech.</span></h1>
            <p className="hero-description">
              Výsledky, četnost čísel a kontrola kombinace na jednom místě.{' '}
              {canSync
                ? 'Historie se ukládá lokálně, takže se při každém otevření znovu nestahuje.'
                : 'Archiv se průběžně doplňuje o nová losování.'}
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#vysledky">Prohlédnout výsledky <span aria-hidden="true">↓</span></a>
              <span className="source-note">Zdroj: <a href="https://www.allwyn.cz/loterie/eurojackpot/kontrola-a-vysledky" target="_blank" rel="noreferrer">Allwyn.cz ↗</a></span>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="hero-ball hero-ball-one">7</div>
            <div className="hero-ball hero-ball-two">18</div>
            <div className="hero-ball hero-ball-three">42</div>
            <div className="hero-star">✦</div>
            <div className="hero-caption">5 + 2 <span>čísla</span></div>
          </div>
        </section>

        <section className="status-row" aria-live="polite">
          <div className="status-item">
            <span className="status-icon">◎</span>
            <span><strong>{totalDraws}</strong> uložených losování</span>
          </div>
          <div className="status-item">
            <span className="status-icon status-icon-gold">↗</span>
            <span>{totalDraws ? 'Historie připravená k analýze' : canSync ? 'Pro načtení historie stiskni Aktualizovat' : 'Archiv je zatím prázdný'}</span>
          </div>
          <div className="status-source">{canSync ? 'Data se obnovují pouze na vyžádání' : 'Nová losování se doplňují průběžně'}</div>
        </section>

        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
            <button type="button" className="text-button" onClick={() => void loadFirstPage()}>Zkusit znovu</button>
          </div>
        )}
        {syncMessage && <div className="alert alert-success" role="status">{syncMessage}</div>}

        <div className="dashboard-grid">
          <section className="panel latest-panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Nejnovější losování</p>
                <h2>Poslední výsledky</h2>
              </div>
              <span className="section-index">01</span>
            </div>
            <LatestDraw draw={latest} loading={loading} onSync={canSync ? refreshFromAllwyn : undefined} syncing={syncing} />
          </section>

          <section className="panel stats-panel" id="statistiky">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Historická četnost</p>
                <h2>Čísla v přehledu</h2>
              </div>
              <span className="section-index">02</span>
            </div>
            <NumberStats drawCount={totalDraws} />
          </section>

          <section className="panel history-panel" id="vysledky">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Archiv tažených čísel</p>
                <h2>Všechna losování <span className="heading-count">{totalDraws || ''}</span></h2>
              </div>
              <span className="section-index">03</span>
            </div>
            <DrawHistory
              draws={draws}
              loading={loading}
              loadingMore={loadingMore}
              hasNextPage={hasNextPage}
              onLoadMore={loadMore}
              onSync={canSync ? refreshFromAllwyn : undefined}
              syncing={syncing}
            />
          </section>

          <section className="panel checker-panel" id="kontrola">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Historická kontrola</p>
                <h2>Prověř svou kombinaci</h2>
              </div>
              <span className="section-index">04</span>
            </div>
            <CombinationChecker onCheck={checkCombination} drawCount={totalDraws} />
          </section>
        </div>
      </main>
      <SitePromo wide />
      </div>

      <footer className="footer">
        <SiteNav current="eurojackpot" />
        <span>Eurojackpot Přehled</span>
        <span>Statistika minulosti není předpověď budoucnosti.</span>
        <a href="https://www.allwyn.cz/loterie/eurojackpot/kontrola-a-vysledky" target="_blank" rel="noreferrer">Oficiální výsledky Allwyn ↗</a>
      </footer>
    </div>
  )
}

export default App
