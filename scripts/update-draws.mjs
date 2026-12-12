// Downloads Eurojackpot draws published by Allwyn and merges them into public/data/draws.json.
// Run with `npm run update-data`. Draws already stored with final winnings are not downloaded again.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as sleep } from 'node:timers/promises'

const API = 'https://www.allwyn.cz/api/draw-info'
const DATA_FILE = resolve(dirname(fileURLToPath(import.meta.url)), '../public/data/draws.json')
const TIER_LABELS = ['5 + 2', '5 + 1', '5 + 0']
const REQUEST_PAUSE_MS = 200

async function getJson(path) {
  const response = await fetch(`${API}${path}`, {
    headers: { Accept: 'application/json', 'User-Agent': 'EurojackpotPrehled/1.0' },
    signal: AbortSignal.timeout(20_000),
  })
  if (!response.ok) {
    throw new Error(`Allwyn odpověděl ${response.status} na ${path}.`)
  }
  const body = await response.text()
  try {
    return JSON.parse(body)
  } catch {
    throw new Error(`Allwyn nevrátil JSON na ${path} (požadavek byl nejspíš zablokován).`)
  }
}

function sortedNumbers(values) {
  return Array.isArray(values)
    ? values.filter(Number.isInteger).sort((a, b) => a - b)
    : []
}

/** Returns null when Allwyn has not published the drawn numbers yet. */
function toDraw(ref, details) {
  const drums = details?.numbers?.mainGameNumbers?.[0]?.drawingDrums
  const mainNumbers = sortedNumbers(drums?.[0])
  const euroNumbers = sortedNumbers(drums?.[1])
  if (mainNumbers.length !== 5 || euroNumbers.length !== 2) return null

  const winningsFinal = details.hasCalculatedWinnings === true
  const czechWinnings = details.mainGameWinnings?.[0] ?? []
  const winsByCountry = details.winsByCountry ?? []
  return {
    id: ref.id,
    drawDate: ref.date,
    name: ref.name ?? ref.date,
    mainNumbers,
    euroNumbers,
    topTiers: TIER_LABELS.map((label, tier) => ({
      label,
      czechWinners: winningsFinal && Number.isInteger(czechWinnings[tier]?.wins) ? czechWinnings[tier].wins : null,
      internationalWinners: winningsFinal ? (winsByCountry[tier] ?? '') : '',
    })),
    winningsFinal,
  }
}

async function readStoredDraws() {
  try {
    return JSON.parse(await readFile(DATA_FILE, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }
}

const stored = new Map((await readStoredDraws()).map((draw) => [draw.id, draw]))
const refs = await getJson('/past-draws/eurojackpot')
if (!Array.isArray(refs) || refs.length === 0) {
  throw new Error('Allwyn nevrátil žádná losování.')
}

let added = 0
let updated = 0
for (const ref of refs) {
  const existing = stored.get(ref.id)
  if (existing?.winningsFinal) continue

  const draw = toDraw(ref, await getJson(`/draws/universal/v2/eurojackpot/${ref.id}`))
  await sleep(REQUEST_PAUSE_MS)
  if (!draw) {
    console.warn(`Losování ${ref.id} (${ref.date}) zatím nemá zveřejněná čísla, přeskakuji.`)
    continue
  }
  if (!existing) {
    added += 1
  } else if (JSON.stringify(existing) !== JSON.stringify(draw)) {
    updated += 1
  } else {
    continue
  }
  stored.set(draw.id, draw)
}

if (added + updated > 0) {
  const draws = [...stored.values()].sort((a, b) => b.drawDate.localeCompare(a.drawDate) || b.id - a.id)
  await mkdir(dirname(DATA_FILE), { recursive: true })
  await writeFile(DATA_FILE, `[\n${draws.map((draw) => `  ${JSON.stringify(draw)}`).join(',\n')}\n]\n`)
}
console.log(`Allwyn nabízí ${refs.length} losování: ${added} nových, ${updated} doplněných, v archivu ${stored.size}.`)
