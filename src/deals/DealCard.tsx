import { STORES, formatPrice, formatValidity, isUpcoming } from './dealsData'
import { StoreLogo } from './StoreLogo'
import type { Deal } from './types'

const BIG_DISCOUNT_PERCENT = 40

export function DealCard({ deal, today, best }: { deal: Deal; today: string; best: boolean }) {
  const upcoming = isUpcoming(deal, today)
  const store = STORES.find((candidate) => candidate.id === deal.store)
  const packageText = deal.detail.toLowerCase().includes(deal.packageText.toLowerCase()) ? '' : deal.packageText
  const description = [deal.detail, packageText].filter(Boolean).join(' · ')
  const classes = ['deal-card', best && 'deal-card-best', upcoming && 'deal-card-upcoming'].filter(Boolean).join(' ')

  return (
    <article className={classes}>
      {best && <span className="deal-ribbon">Nejnižší cena</span>}
      <div className="deal-card-top">
        <StoreLogo store={deal.store} />
        <span className={`deal-validity ${deal.validTo === today ? 'deal-validity-last' : ''}`}>
          {formatValidity(deal, today)}
        </span>
      </div>

      <h3>{deal.name}</h3>
      {description && <p className="deal-detail">{description}</p>}

      <div className="deal-price-row">
        <strong className="deal-price">{formatPrice(deal.price)}</strong>
        {deal.oldPrice !== null && <s className="deal-old-price">{formatPrice(deal.oldPrice)}</s>}
        {deal.discountPercent !== null && (
          <span className={`deal-discount ${deal.discountPercent >= BIG_DISCOUNT_PERCENT ? 'deal-discount-big' : ''}`}>
            −{deal.discountPercent} %
          </span>
        )}
      </div>
      <p className="deal-unit">
        <strong>{formatPrice(deal.unitPrice)}</strong> za {deal.unitLabel}
      </p>

      {deal.loyaltyPrice !== null && deal.loyaltyUnitPrice !== null && (
        <p className="deal-loyalty">
          S {store?.loyalty}: <strong>{formatPrice(deal.loyaltyPrice)}</strong>
          <span> ({formatPrice(deal.loyaltyUnitPrice)} za {deal.unitLabel})</span>
        </p>
      )}
      {deal.estimated && (
        <p className="deal-estimated" title="Cena byla k produktu přiřazena automaticky podle rozložení stránky letáku.">
          Cena přečtena z letáku automaticky, ověř ji v letáku.
        </p>
      )}

      <a className="deal-link" href={deal.url} target="_blank" rel="noreferrer">
        {deal.estimated ? 'Otevřít stranu letáku' : store?.linkLabel} <span aria-hidden="true">↗</span>
      </a>
    </article>
  )
}
