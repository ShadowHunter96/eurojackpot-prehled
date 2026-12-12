export type PrizeTier = {
  label: string
  czechWinners: number | null
  internationalWinners: string
}

export type Draw = {
  id: number
  drawDate: string
  name: string
  mainNumbers: number[]
  euroNumbers: number[]
  topTiers: PrizeTier[]
}

export type DrawPage = {
  items: Draw[]
  page: number
  size: number
  total: number
  hasNext: boolean
}

export type NumberFrequency = {
  number: number
  count: number
}

export type Stats = {
  drawsAnalyzed: number
  requestedWindow: number
  mainNumbers: NumberFrequency[]
  euroNumbers: NumberFrequency[]
}

export type SyncResult = {
  availableDraws: number
  insertedDraws: number
  latestDraw: string
  syncedAt: string
}

export type CombinationResult = {
  checkedDraws: number
  exactMatches: Draw[]
}
