import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { parseLeafletPage, parseLeafletValidity } from '../scripts/deals/albertLayout.mjs'
import { classifyProduct, toDeal } from '../scripts/deals/classify.mjs'
import { parseKauflandPage } from '../scripts/deals/kaufland.mjs'
import { parseLidlPage } from '../scripts/deals/lidl.mjs'

async function leafletPage(number) {
  const items = JSON.parse(await readFile(new URL(`./fixtures/albert-page-${number}.json`, import.meta.url), 'utf8'))
  return new Map(parseLeafletPage(items).map((offer) => [offer.name, offer]))
}

const offer = (overrides) => ({ store: 'kaufland', name: 'Kuře bez drobů', quantityText: 'cena za 1 kg', price: 59.9, url: 'https://example.test', ...overrides })

test('only raw chicken, salmon/tuna, squid/octopus, milk and pizza are followed', () => {
  assert.deepEqual(classifyProduct('K-Purland Kuře bez drobů', 'balené'), { category: 'chicken', kind: 'whole' })
  assert.deepEqual(classifyProduct('Kuřecí stehenní řízky'), { category: 'chicken', kind: 'thighs' })
  assert.deepEqual(classifyProduct('Kuřecí prsní řízky'), { category: 'chicken', kind: 'breast' })
  assert.deepEqual(classifyProduct('Kuřecí špalíčky XXL'), { category: 'chicken', kind: 'other' })
  assert.deepEqual(classifyProduct('Sun&Sea Tuňák'), { category: 'fish', kind: 'tuna' })
  assert.deepEqual(classifyProduct('K-Gold Edition Chobotnice', '2 chapadla'), { category: 'seafood', kind: 'octopus' })
  assert.deepEqual(classifyProduct('Kalamáry kroužky v těstíčku'), { category: 'seafood', kind: 'squid' })
  assert.deepEqual(classifyProduct('Olihně čištěné, mražené'), { category: 'seafood', kind: 'squid' })
  assert.deepEqual(classifyProduct('Pragolaktos Mléko trvanlivé'), { category: 'milk', kind: 'uht' })
  assert.deepEqual(classifyProduct('Dr.Oetker Pizza Ristorante', 'Prosciutto'), { category: 'pizza', kind: 'pizza' })

  for (const name of ['Vodňanské kuřecí párky', 'Giana Tuňákový salát', 'Krajanka Kefírové mléko', 'Felix s lososem', 'Těsto na pizzu', 'Vepřová plec', 'Chobotnice plyšová', 'Salát s kalamáry']) {
    assert.equal(classifyProduct(name), null, name)
  }
})

test('deals are compared by a unit price derived from the printed package', () => {
  const tuna = toDeal(offer({ name: 'Sun&Sea Tuňák', quantityText: '3x70 g JVP-80 g/3x56 g', price: 64.9, oldPrice: 145.9, discountPercent: 55 }))
  assert.equal(tuna.unitPrice, 30.9)
  assert.equal(tuna.unitLabel, '100 g')

  // A package range is priced by its smallest size so the comparison never flatters the offer.
  const pizza = toDeal(offer({ name: 'Dr.Oetker Pizza Ristorante', quantityText: '295 g-360 g', price: 54.9, oldPrice: 89.9, loyaltyPrice: 49.9 }))
  assert.equal(pizza.unitPrice, 18.61)
  assert.equal(pizza.loyaltyUnitPrice, 16.92)
  assert.equal(pizza.discountPercent, 39)

  assert.equal(toDeal(offer({ name: 'LEGO Minecraft Kuřecí žokej', quantityText: 'cena za 1 kus' })), null)
  assert.equal(toDeal(offer({ name: 'Dřevěná pizza', quantityText: 'cena za 1 sadu' })), null)
  assert.equal(toDeal(offer({ name: 'Pizza šunková', quantityText: '75 g', price: 17.9 })), null)
})

test('leaflet prices are paired with the right product in a dense page', async () => {
  const offers = await leafletPage(21)

  // Verified through the printed unit price even though another badge is closer.
  const organic = offers.get("Nature's Promise Bio Kuřecí spodní stehna")
  assert.deepEqual([organic.price, organic.oldPrice, organic.verified], [109.9, 139.9, true])

  // Neighbouring tiles: each badge sits between two product names.
  assert.equal(offers.get('Hovězí zadní bez kosti – kýta').price, 299)
  assert.equal(offers.get('Hovězí nízká roštěná').price, 379)
  assert.equal(offers.get('Tilápie – filet').price, 23.9)
  assert.deepEqual([offers.get('Tuňák – steak').price, offers.get('Tuňák – steak').discountPercent], [35.9, 10])

  assert.equal(offers.get('Albertovo čerstvé Kuře bez drobů a 2 čtvrtky').price, 59.9)
  assert.equal(offers.get('Albertovo čerstvé Kuřecí horní a spodní stehna mix').price, 89.9)
  assert.deepEqual([offers.get('Kuřecí prsní řízky').price, offers.get('Kuřecí prsní řízky').oldPrice], [99.9, 229])
})

test('leaflet app prices and weekend-only offers are told apart', async () => {
  const offers = await leafletPage(9)

  const milk = offers.get('Trvanlivé mléko 3,5%')
  assert.deepEqual([milk.price, milk.appPrice, milk.oldPrice], [16.9, 11.9, 27.9])
  assert.equal(milk.validTo, null)

  const quarters = offers.get('Albertovo čerstvé Kuřecí zadní čtvrtky')
  assert.deepEqual([quarters.price, quarters.oldPrice, quarters.discountPercent], [54.9, 109.9, 50])
  assert.deepEqual([quarters.validFrom, quarters.validTo], ['2026-12-11', '2026-12-13'])

  // "▼ 7,90 Kč" is the lowest price of the past 30 days, not the offer.
  assert.equal(offers.get('Trvanlivé mléko 1,5%').price, 8.9)
})

test('leaflet validity is read from the cover, including a New Year overlap', () => {
  assert.deepEqual(parseLeafletValidity('Od 9. 12. do 15. 12. 2026 www.albert.cz'), { validFrom: '2026-12-09', validTo: '2026-12-15' })
  assert.deepEqual(parseLeafletValidity('Od 30. 12. do 5. 1. 2027'), { validFrom: '2026-12-30', validTo: '2027-01-05' })
})

test('Kaufland offers skip non-food sections and respect section sale dates', () => {
  const section = (name, offers, dates = {}) => ({ name, salesFrom: '2026-12-09', salesTo: '2026-12-15', ...dates, offers })
  const item = (klNr, title, extra = {}) => ({ klNr, title, subtitle: '', price: 10, unit: '1 kg', dateFrom: '2026-12-09', dateTo: '2026-12-15', ...extra })
  const data = {
    component: 'OfferTemplate',
    props: { offerData: { cycles: [{ categories: [
      section('01_Maso__drůbež__uzeniny', [item('1', 'K-Purland', { subtitle: 'Kuře bez drobů\nbalené', formattedOldPrice: '89,90', loyaltyFormattedPrice: '8,90' })]),
      section('09_Drogerie__dětská_výživa_a_péče__krmiva', [item('2', 'Krmivo s kuřecím')]),
      section('CZ261211S', [item('2', 'Krmivo s kuřecím'), item('3', 'Kuřecí křídla')], { salesFrom: '2026-12-11', salesTo: '2026-12-13' }),
    ] }] } },
  }
  const html = `<script>window.SSR = window.SSR || {}; window.SSR['abc'] = ${JSON.stringify(data)};</script>`

  const offers = parseKauflandPage(html)

  assert.deepEqual(offers.map((entry) => entry.name.trim()), ['K-Purland Kuře bez drobů', 'Kuřecí křídla'])
  assert.deepEqual([offers[0].detail, offers[0].oldPrice, offers[0].loyaltyPrice], ['balené', 89.9, 8.9])
  assert.deepEqual([offers[1].validFrom, offers[1].validTo], ['2026-12-11', '2026-12-13'])
})

test('Lidl offers come from the product tiles embedded in a category page', () => {
  const tile = (product) => `<div data-grid-data="${JSON.stringify(product).replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"></div>`
  const html = tile({
    fullTitle: '- Kuřecí zadní čtvrtky',
    canonicalUrl: '/p/kureci-zadni-ctvrtky/p1',
    keyfacts: { description: '<ul><li>chlazené</li></ul>' },
    price: { price: 59.9, basePrice: { text: 'cena za 1 kg' } },
    regionsPrices: { 1: { currentPrice: { discount: { discountText: 'Ušetřete* 25%' } } } },
    storeStartDate: 1797202800,
    storeEndDate: 1798153199,
  }) + tile({
    fullTitle: 'MILKPOL Máslo',
    price: { price: 24.9, oldPrice: 39.9, packaging: { text: '250 g' }, basePrice: { text: '1 kg = 99,60 Kč' }, discount: { percentageDiscount: 38 } },
  })

  const [chicken, butter] = parseLidlPage(html)

  assert.deepEqual(
    [chicken.name, chicken.quantityText, chicken.discountPercent, chicken.validFrom, chicken.validTo, chicken.url],
    ['Kuřecí zadní čtvrtky', 'cena za 1 kg', 25, '2026-12-14', '2026-12-24', 'https://www.lidl.cz/p/kureci-zadni-ctvrtky/p1'],
  )
  assert.deepEqual([butter.quantityText, butter.oldPrice, butter.discountPercent], ['250 g', 39.9, 38])
})
