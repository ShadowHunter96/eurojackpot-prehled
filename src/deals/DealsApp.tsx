import { useEffect, useMemo, useState } from 'react'
import '../index.css'
import './deals.css'
import { DealCard } from './DealCard'
import { CATEGORIES, STORES, cheapestDeal, currentDeals, formatDay, formatOfferCount, formatPrice, isUpcoming, todayIso } from './dealsData'
import { StoreLogo } from './StoreLogo'
import type { CategoryId, DealsData, StoreId } from './types'

const ALL_KINDS = 'all'

export function DealsApp() {
  const [data, setData] = useState<DealsData | null>(null)
  const [error, setError] = useState('')
  const [hiddenStores, setHiddenStores] = useState<StoreId[]>([])
  const [kinds, setKinds] = useState<Partial<Record<CategoryId, string>>>({})
  const today = useMemo(() => todayIso(), [])

  useEffect(() => {
    let cancelled = false
    fetch(new URL('../data/deals.json', document.baseURI), { cache: 'no-cache' })
      .then((response) => {
        if (!response.ok) throw new Error(`Nabídky se nepodařilo načíst (${response.status}).`)
        return response.json() as Promise<DealsData>
      })
      .then((loaded) => {
        if (!cancelled) setData(loaded)
      })
      .catch((loadError: unknown) => {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Nabídky se nepodařilo načíst.')
      })
    return () => { cancelled = true }
  }, [])

  const deals = useMemo(
    () => currentDeals(data?.deals ?? [], today).filter((deal) => !hiddenStores.includes(deal.store)),
    [data, hiddenStores, today],
  )

  const toggleStore = (store: StoreId) => {
    setHiddenStores((current) => current.includes(store) ? current.filter((id) => id !== store) : [...current, store])
  }

  return (
    <div className="deals-shell">
      <header className="deals-topbar">
        <a className="deals-brand" href="./" aria-label="Slevy v supermarketech">
          <span className="deals-brand-mark" aria-hidden="true">%</span>
          <span>Slevy <strong>v supermarketech</strong></span>
        </a>
        <nav className="deals-nav" aria-label="Kategorie">
          {CATEGORIES.map((category) => <a key={category.id} href={`#${category.id}`}>{category.title}</a>)}
        </nav>
        <a className="deals-back" href="../">Eurojackpot přehled <span aria-hidden="true">→</span></a>
      </header>

      <main>
        <section className="deals-hero">
          <p className="deals-eyebrow">Akční nabídky Lidlu, Kauflandu a Albertu</p>
          <h1>Kde je teď <span>nejlevněji?</span></h1>
          <p className="deals-hero-text">
            Kuře, losos a tuňák, mléko a pizza v aktuálních akcích, přepočítané na stejnou jednotku,
            aby šly ceny mezi obchody porovnat.
          </p>
          <div className="deals-highlights">
            {CATEGORIES.map((category) => {
              const best = cheapestDeal(deals.filter((deal) => deal.category === category.id), today)
              return (
                <a className="deals-highlight" href={`#${category.id}`} key={category.id}>
                  <span className="deals-highlight-title">{category.title}</span>
                  {best ? (
                    <>
                      <strong>{formatPrice(best.unitPrice)}</strong>
                      <span className="deals-highlight-unit">za {best.unitLabel}{isUpcoming(best, today) ? ' · brzy' : ''}</span>
                      <StoreLogo store={best.store} />
                    </>
                  ) : (
                    <span className="deals-highlight-unit">{data ? 'teď bez akce' : 'načítám…'}</span>
                  )}
                </a>
              )
            })}
          </div>
        </section>

        <section className="deals-toolbar" aria-label="Obchody">
          <span className="deals-toolbar-label">Zobrazit obchody</span>
          <div className="deals-store-toggles">
            {STORES.map((store) => {
              const status = data?.stores.find((candidate) => candidate.id === store.id)
              const shown = !hiddenStores.includes(store.id)
              return (
                <button
                  type="button"
                  key={store.id}
                  className={`deals-store-toggle ${shown ? 'is-on' : ''}`}
                  aria-pressed={shown}
                  onClick={() => toggleStore(store.id)}
                >
                  <StoreLogo store={store.id} size="large" />
                  <span className={`deals-store-status ${status && !status.ok ? 'is-stale' : ''}`}>
                    {!status ? '…'
                      : !status.fetchedAt ? 'data zatím nejsou'
                        : status.ok ? `aktualizováno ${formatDay(status.fetchedAt)}`
                          : `poslední data z ${formatDay(status.fetchedAt)}`}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {error && <div className="deals-alert" role="alert">{error}</div>}
        {!data && !error && <div className="deals-empty">Načítám nabídky…</div>}

        {data && CATEGORIES.map((category) => {
          const inCategory = deals.filter((deal) => deal.category === category.id)
          const availableKinds = category.kinds.filter((kind) => inCategory.some((deal) => deal.kind === kind.id))
          const selected = availableKinds.some((kind) => kind.id === kinds[category.id]) ? kinds[category.id] : ALL_KINDS
          const shown = selected === ALL_KINDS ? inCategory : inCategory.filter((deal) => deal.kind === selected)
          const best = cheapestDeal(shown, today)
          return (
            <section className="deals-category" id={category.id} key={category.id}>
              <div className="deals-category-heading">
                <div>
                  <h2>{category.title}</h2>
                  <p>Seřazeno od nejlevnějšího · {category.comparedBy}</p>
                </div>
                <span className="deals-count">{formatOfferCount(shown.length)}</span>
              </div>

              {availableKinds.length > 1 && (
                <div className="deals-chips" role="group" aria-label={`Druh: ${category.title}`}>
                  {[{ id: ALL_KINDS, label: 'Vše' }, ...availableKinds].map((kind) => (
                    <button
                      type="button"
                      key={kind.id}
                      className={`deals-chip ${selected === kind.id ? 'is-on' : ''}`}
                      aria-pressed={selected === kind.id}
                      onClick={() => setKinds((current) => ({ ...current, [category.id]: kind.id }))}
                    >
                      {kind.label}
                    </button>
                  ))}
                </div>
              )}

              {shown.length === 0 ? (
                <div className="deals-empty">Ve vybraných obchodech teď není žádná akce.</div>
              ) : (
                <div className="deals-grid">
                  {shown.map((deal) => (
                    <DealCard
                      key={`${deal.store}|${deal.name}|${deal.price}|${deal.validFrom}|${deal.validTo}`}
                      deal={deal}
                      today={today}
                      best={deal === best}
                    />
                  ))}
                </div>
              )}
            </section>
          )
        })}
      </main>

      <footer className="deals-footer">
        <p>
          Ceny pocházejí z veřejných nabídek obchodů{data ? ` (stav k ${formatDay(data.generatedAt)})` : ''} a mohou se
          v jednotlivých prodejnách lišit. U balení s rozsahem hmotnosti se jednotková cena počítá z nejmenšího balení.
        </p>
        <p>
          Albert nemá nabídky ve strojově čitelné podobě, proto se jeho ceny čtou automaticky z letáku pro
          hypermarkety; u označených položek si cenu ověř přímo v letáku.
        </p>
      </footer>
    </div>
  )
}
