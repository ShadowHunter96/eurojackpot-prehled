import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { parseLeafletPage, parseLeafletValidity } from './albertLayout.mjs'
import { toDeal } from './classify.mjs'
import { getText, httpGet } from './http.mjs'

export const SOURCE_URL = 'https://www.albert.cz/aktualni-letaky'
const LEAFLET_HOST = 'https://letaky.albert.cz'

/** Positioned text of every page; `y` is the baseline measured from the top of the page. */
async function readPdfPages(data) {
  const document = await getDocument({ data: new Uint8Array(data), verbosity: 0 }).promise
  const pages = []
  for (let number = 1; number <= document.numPages; number++) {
    const page = await document.getPage(number)
    const { height } = page.getViewport({ scale: 1 })
    const content = await page.getTextContent()
    pages.push({
      number,
      items: content.items
        .filter((item) => item.str.trim())
        .map((item) => ({
          s: item.str.trim(),
          x: item.transform[4],
          y: height - item.transform[5],
          h: Math.hypot(item.transform[2], item.transform[3]),
          w: item.width,
        })),
    })
  }
  return pages
}

function describe(description) {
  return description.split('•').map((part) => part.trim()).filter(Boolean).join(', ')
}

/**
 * Albert publishes offers only as a PDF leaflet (its online shop closed in 2025), so prices are
 * read from the leaflet's text layout; see albertLayout.mjs.
 */
export async function scrapeAlbert() {
  const overview = await getText(SOURCE_URL)
  const slug = /letaky\.albert\.cz\/(\d+hm_akcni_letak)\b/.exec(overview)?.[1]
  if (!slug) throw new Error('Na webu Albertu není odkaz na aktuální leták hypermarketů.')

  const leafletUrl = `${LEAFLET_HOST}/${slug}`
  const viewer = await getText(`${leafletUrl}/`)
  const pdfUrl = /"downloadPdfUrl":("(?:[^"\\]|\\.)*")/.exec(viewer)?.[1]
  if (!pdfUrl) throw new Error('Leták Albertu nenabízí PDF ke stažení.')
  const pdf = await httpGet(JSON.parse(pdfUrl), { accept: 'application/pdf' })
  if (pdf.status !== 200) throw new Error(`PDF letáku Albertu vrátilo HTTP ${pdf.status}.`)

  const pages = await readPdfPages(pdf.body)
  const validity = parseLeafletValidity(pages[0]?.items.map((item) => item.s).join(' '))
  const offers = pages.flatMap((page) => parseLeafletPage(page.items).map((offer) => ({
    store: 'albert',
    name: offer.name,
    detail: describe(offer.description),
    quantityText: offer.description,
    price: offer.price,
    oldPrice: offer.oldPrice,
    discountPercent: offer.discountPercent,
    loyaltyPrice: offer.appPrice,
    validFrom: offer.validFrom ?? validity?.validFrom ?? null,
    validTo: offer.validTo ?? validity?.validTo ?? null,
    url: `${leafletUrl}/page/${page.number}`,
    // Without a printed unit price the price was matched to the product by position only.
    estimated: !offer.verified,
  })))
  return { offersSeen: offers.length, deals: offers.map(toDeal).filter(Boolean) }
}
