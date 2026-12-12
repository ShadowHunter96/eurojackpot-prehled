import type { CombinationResult, Draw, DrawPage, NumberFrequency, Stats } from './types'

const MAIN_NUMBER_MAX = 50
const EURO_NUMBER_MAX = 12

export function pageOf(draws: Draw[], page: number, size: number): DrawPage {
  const start = page * size
  return {
    items: draws.slice(start, start + size),
    page,
    size,
    total: draws.length,
    hasNext: start + size < draws.length,
  }
}

function frequencies(draws: Draw[], pick: (draw: Draw) => number[], maxNumber: number): NumberFrequency[] {
  const counts = new Array<number>(maxNumber + 1).fill(0)
  for (const draw of draws) {
    for (const number of pick(draw)) {
      if (number >= 1 && number <= maxNumber) counts[number] += 1
    }
  }
  return counts
    .slice(1)
    .map((count, index) => ({ number: index + 1, count }))
    .sort((a, b) => b.count - a.count || a.number - b.number)
}

/** `window` limits the analysis to the most recent draws; 0 means the whole archive. */
export function computeStats(draws: Draw[], window: number): Stats {
  const selected = window > 0 ? draws.slice(0, window) : draws
  return {
    drawsAnalyzed: selected.length,
    requestedWindow: window,
    mainNumbers: frequencies(selected, (draw) => draw.mainNumbers, MAIN_NUMBER_MAX),
    euroNumbers: frequencies(selected, (draw) => draw.euroNumbers, EURO_NUMBER_MAX),
  }
}

function combinationKey(numbers: number[]) {
  return [...numbers].sort((a, b) => a - b).join(',')
}

export function findExactMatches(draws: Draw[], mainNumbers: number[], euroNumbers: number[]): CombinationResult {
  const mainKey = combinationKey(mainNumbers)
  const euroKey = combinationKey(euroNumbers)
  return {
    checkedDraws: draws.length,
    exactMatches: draws.filter(
      (draw) => combinationKey(draw.mainNumbers) === mainKey && combinationKey(draw.euroNumbers) === euroKey,
    ),
  }
}
