import { toDeal } from './classify.mjs'
import { getText } from './http.mjs'
import { parseNumber } from './units.mjs'

export const SOURCE_URL = 'https://prodejny.kaufland.cz/nabidka/prehled.html?kloffer-week=current'

// Weekly leaflet sections are numbered ("01_Maso__drůbež__uzeniny"); themed ones (Superkauf, XTRA…) are not.
const NUMBERED_SECTION = /^\d{2}a?_/
const FOOD_SECTION = /^(01|01a|03|04|05|06)_/

function later(a, b) {
  return !a ? b : !b ? a : a > b ? a : b
}

function earlier(a, b) {
  return !a ? b : !b ? a : a < b ? a : b
}

/** Offers from the JSON that the offers page embeds for its client-side app. */
export function parseKauflandPage(html) {
  const blocks = [...html.matchAll(/window\.SSR\['[^']+'\]\s*=\s*(\{.*?\});?\s*<\/script>/gs)]
    .map((match) => JSON.parse(match[1]))
  const cycles = blocks.find((block) => block.component === 'OfferTemplate')?.props?.offerData?.cycles
  if (!Array.isArray(cycles)) throw new Error('Stránka Kauflandu neobsahuje data nabídky.')

  const sections = cycles.flatMap((cycle) => cycle.categories ?? [])
  // An article listed in a non-food weekly section (pet food, toys) is never groceries we follow.
  const nonFood = new Set(sections
    .filter((section) => NUMBERED_SECTION.test(section.name) && !FOOD_SECTION.test(section.name))
    .flatMap((section) => (section.offers ?? []).map((offer) => offer.klNr)))

  return sections.flatMap((section) => (section.offers ?? [])
    .filter((offer) => !nonFood.has(offer.klNr))
    .map((offer) => {
      const [product = '', ...notes] = (offer.subtitle ?? '').split('\n').map((line) => line.trim()).filter(Boolean)
      return {
        store: 'kaufland',
        name: `${offer.title ?? ''} ${product}`,
        detail: notes.join(', '),
        quantityText: offer.unit ?? '',
        packageText: offer.unit ?? '',
        price: offer.price,
        oldPrice: offer.formattedOldPrice ? parseNumber(offer.formattedOldPrice) : null,
        discountPercent: offer.discount ?? null,
        loyaltyPrice: offer.loyaltyFormattedPrice ? parseNumber(offer.loyaltyFormattedPrice) : null,
        validFrom: later(offer.dateFrom, section.salesFrom) ?? null,
        validTo: earlier(offer.dateTo, section.salesTo) ?? null,
        url: SOURCE_URL,
      }
    }))
}

export async function scrapeKaufland() {
  const offers = parseKauflandPage(await getText(SOURCE_URL))
  return { offersSeen: offers.length, deals: offers.map(toDeal).filter(Boolean) }
}
