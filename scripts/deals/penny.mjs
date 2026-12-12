import { toDeal } from './classify.mjs'
import { getText } from './http.mjs'

export const SOURCE_URL = 'https://www.penny.cz/category/vsechny-akce-99000000'

// Nuxt serializes its server-rendered state as an array of references.
function decodeNuxt(values, index, cache = new Map()) {
  if (index < 0) return null
  if (cache.has(index)) return cache.get(index)
  const value = values[index]
  if (Array.isArray(value)) {
    if (typeof value[0] === 'string') {
      if (!['ShallowReactive', 'Reactive', 'Ref', 'EmptyRef'].includes(value[0])) {
        throw new Error(`Neznámý typ dat Penny: ${value[0]}`)
      }
      return decodeNuxt(values, value[1], cache)
    }
    const result = []
    cache.set(index, result)
    value.forEach((item) => result.push(decodeNuxt(values, item, cache)))
    return result
  }
  if (value && typeof value === 'object') {
    const result = {}
    cache.set(index, result)
    for (const [key, item] of Object.entries(value)) result[key] = decodeNuxt(values, item, cache)
    return result
  }
  return value
}

export function parsePennyPage(html) {
  const match = /<script[^>]*id="__NUXT_DATA__"[^>]*>(.*?)<\/script>/s.exec(html)
  if (!match) throw new Error('Na stránce Penny chybí data nabídek.')
  const values = JSON.parse(match[1])
  const rootIndex = values[0]?.[1]
  const dataIndex = values[values[rootIndex]?.data]?.[1]
  const entry = Object.entries(values[dataIndex] ?? {}).find(([key]) =>
    key.startsWith('page-with-products-/api/product-discovery/categories/vsechny-akce-99000000/products-'))
  const data = entry ? decodeNuxt(values, entry[1]) : null
  if (!data || !Array.isArray(data.products) || !Number.isInteger(data.pages) || data.pages < 1) {
    throw new Error('Stránkování nabídek Penny má neočekávaný formát.')
  }
  return data
}

export function pennyOffer(product) {
  const units = { gr: 'g', kg: 'kg', ml: 'ml', lt: 'l', l: 'l' }
  const unit = units[product.volumeLabelKey]
  const quantity = unit && product.amount ? `${product.amount} ${unit}` : ''
  const price = product.price ?? {}
  return {
    store: 'penny',
    name: product.name ?? '',
    detail: product.descriptionShort ?? '',
    quantityText: quantity,
    packageText: quantity,
    price: price.regular?.value / 100,
    oldPrice: price.crossed / 100,
    discountPercent: price.discountPercentage < 0 ? -price.discountPercentage : null,
    loyaltyPrice: price.loyalty?.value / 100,
    validFrom: price.validityStart ?? null,
    validTo: price.validityEnd ?? null,
    url: product.slug ? `https://www.penny.cz/products/${encodeURIComponent(product.slug)}` : SOURCE_URL,
  }
}

export async function scrapePenny() {
  const first = parsePennyPage(await getText(SOURCE_URL))
  const products = [...first.products]
  for (let page = 2; page <= first.pages; page++) {
    const next = parsePennyPage(await getText(`${SOURCE_URL}?page=${page}`))
    if (next.pages !== first.pages || next.products.length === 0) throw new Error('Nabídka Penny se během čtení změnila.')
    products.push(...next.products)
  }
  return { offersSeen: products.length, deals: products.map(pennyOffer).map(toDeal).filter(Boolean) }
}
