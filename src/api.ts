import { computeStats, findExactMatches, pageOf } from './drawAnalysis'
import type { CombinationResult, Draw, DrawPage, Stats, SyncResult } from './types'

// 'api' talks to the local Spring Boot backend; otherwise the site reads the published draws.json.
const useBackend = import.meta.env.VITE_DATA_SOURCE === 'api'

export const canSync = useBackend

let archive: Promise<Draw[]> | undefined

function loadArchive(): Promise<Draw[]> {
  archive ??= fetch(`${import.meta.env.BASE_URL}data/draws.json`, { cache: 'no-cache' })
    .then(async (response) => {
      if (!response.ok) throw new Error(`Archiv výsledků se nepodařilo načíst (${response.status}).`)
      const draws = (await response.json()) as Draw[]
      return draws.sort((a, b) => b.drawDate.localeCompare(a.drawDate) || b.id - a.id)
    })
    .catch((error: unknown) => {
      archive = undefined
      throw error
    })
  return archive
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  })

  if (!response.ok) {
    let message = `Požadavek selhal (${response.status}).`
    try {
      const body = (await response.json()) as { message?: string }
      if (body.message) message = body.message
    } catch {
      // Keep the HTTP status message when the server doesn't return JSON.
    }
    throw new Error(message)
  }

  return response.json() as Promise<T>
}

export async function getDrawPage(page: number, size: number): Promise<DrawPage> {
  if (!useBackend) return pageOf(await loadArchive(), page, size)
  return requestJson(`/api/draws?page=${page}&size=${size}`)
}

export async function getStats(window: number): Promise<Stats> {
  if (!useBackend) return computeStats(await loadArchive(), window)
  return requestJson(`/api/stats?window=${window}`)
}

export function syncDraws(): Promise<SyncResult> {
  return requestJson('/api/draws/sync', { method: 'POST' })
}

export async function checkCombination(mainNumbers: number[], euroNumbers: number[]): Promise<CombinationResult> {
  if (!useBackend) return findExactMatches(await loadArchive(), mainNumbers, euroNumbers)
  return requestJson('/api/combinations/check', {
    method: 'POST',
    body: JSON.stringify({ mainNumbers, euroNumbers }),
  })
}
