// Wizz Air: the route map and the fare timetable behind the calendar on wizzair.com.
// The API sits under a version number that changes with every release of the website,
// so the current one is read from the website first.
import { getJson, mapLimit, request, roundPrice } from './http.mjs'

export const SOURCE_URL = 'https://www.wizzair.com/cs-cz'
// The timetable answers at most about a month per request.
const WINDOW_DAYS = 30
const WINDOWS = 12

export function parseWizzVersion(html) {
  const match = html.match(/be\.wizzair\.com\/(\d+\.\d+\.\d+)/)
  if (!match) throw new Error('Na stránce Wizz Air chybí verze API.')
  return match[1]
}

/** Direct routes from `origin` in the map answer; city-wide codes such as LON are left out. */
export function parseWizzRoutes(map, origin) {
  const cities = new Map(map.cities.map((city) => [city.iata, city]))
  const from = cities.get(origin)
  if (!from) return []
  return from.connections
    .filter((connection) => connection.isDirectFlight !== false && !connection.isConnected)
    .map((connection) => cities.get(connection.iata))
    .filter((city) => city && city.mac !== city.iata)
    .map((city) => ({
      code: city.iata,
      name: city.shortName.replace(/\s+/g, ' ').trim(),
      countryCode: city.countryCode?.toUpperCase() ?? '',
    }))
}

export function bookingUrl(origin, destination, date) {
  return `https://www.wizzair.com/cs-cz/booking/select-flight/${origin}/${destination}/${date}/null/1/0/0/null`
}

/** Days with a regular fare from a timetable answer; days marked checkPrice have no price yet. */
export function parseWizzTimetable(answer) {
  return (answer?.outboundFlights ?? [])
    .filter((day) => day.priceType === 'price' && day.price?.amount > 0)
    .map((day) => {
      const date = day.departureDate.slice(0, 10)
      const departure = [...(day.departureDates ?? [])].sort()[0] ?? day.departureDate
      return {
        carrier: 'wizzair',
        from: day.departureStation,
        to: day.arrivalStation,
        date,
        departure: departure.slice(0, 16),
        arrival: null,
        price: roundPrice(day.price.amount),
        currency: day.price.currencyCode,
        url: bookingUrl(day.departureStation, day.arrivalStation, date),
      }
    })
}

function addDays(iso, days) {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export async function scrapeWizzair(origin, today) {
  const page = await request(SOURCE_URL, { headers: { Accept: 'text/html' } })
  const api = `https://be.wizzair.com/${parseWizzVersion(page.text)}/Api`
  const headers = { Origin: 'https://www.wizzair.com', Referer: SOURCE_URL }
  const destinations = parseWizzRoutes(await getJson(`${api}/asset/map?languageCode=cs-cz`, { headers }), origin)
  if (destinations.length === 0) throw new Error('Wizz Air nevrátil žádné destinace.')
  const windows = Array.from({ length: WINDOWS }, (_, index) => addDays(today, index * WINDOW_DAYS))
  const jobs = destinations.flatMap((destination) => windows.map((start) => ({ destination, start })))
  let failed = 0
  const results = await mapLimit(jobs, 2, async ({ destination, start }) => {
    const body = JSON.stringify({
      flightList: [{ departureStation: origin, arrivalStation: destination.code, from: start, to: addDays(start, WINDOW_DAYS - 1) }],
      priceType: 'regular', adultCount: 1, childCount: 0, infantCount: 0,
    })
    try {
      const { status, text } = await request(`${api}/search/timetable`, {
        method: 'POST', body, headers: { ...headers, 'Content-Type': 'application/json' },
      })
      // A window past the published timetable is answered with a validation error, not a failure.
      if (status === 400) return []
      if (status !== 200) throw new Error(`HTTP ${status}`)
      return parseWizzTimetable(JSON.parse(text))
    } catch (error) {
      failed++
      console.warn(`Wizz Air ${origin}→${destination.code} od ${start}: ${error.message}`)
      return []
    }
  })
  if (failed > jobs.length / 2) throw new Error(`Nepodařilo se načíst ${failed} z ${jobs.length} kalendářů.`)
  return { destinations, fares: results.flat().filter((fare) => fare.date >= today), failed }
}
