// Seeds public/data/price-history.json from every committed version of public/data/deals.json.
// Run once with `node scripts/backfill-price-history.mjs`; versions already in the history only move `lastSeen`.
import { execFileSync } from 'node:child_process'
import { readHistory, recordHistory } from './deals/historyFile.mjs'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
const commits = git('log', '--reverse', '--format=%H %cI', '--', 'public/data/deals.json').trim().split('\n').filter(Boolean)

let history = await readHistory()
for (const line of commits) {
  const [hash, committedAt] = line.split(' ')
  const data = JSON.parse(git('show', `${hash}:public/data/deals.json`))
  // Offers of a store that could not be read were carried over from an earlier version.
  const fresh = new Set(data.stores.filter((store) => store.ok).map((store) => store.id))
  const deals = data.deals.filter((deal) => fresh.has(deal.store))
  history = await recordHistory(history, deals, data.generatedAt ?? committedAt)
  console.log(`${hash.slice(0, 7)} ${data.generatedAt ?? committedAt}: ${deals.length} nabídek`)
}
const products = Object.values(history.products)
const offers = products.reduce((sum, product) => sum + product.offers.length, 0)
const periods = new Set(products.flatMap((product) => product.offers.map((offer) => `${offer.validFrom}..${offer.validTo}`)))
console.log(`Historie: ${products.length} produktů, ${offers} akčních období (${periods.size} různých platností).`)
