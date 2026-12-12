import assert from 'node:assert/strict'
import { test } from 'node:test'
import { computeStats, findExactMatches, pageOf } from '../src/drawAnalysis.ts'
import type { Draw } from '../src/types.ts'

function draw(id: number, drawDate: string, mainNumbers: number[], euroNumbers: number[]): Draw {
  return { id, drawDate, name: `Tah ${id}`, mainNumbers, euroNumbers, topTiers: [] }
}

const newest = draw(3, '2026-12-11', [1, 21, 22, 27, 43], [1, 2])
const middle = draw(2, '2026-12-08', [1, 4, 17, 24, 47], [7, 8])
const oldest = draw(1, '2026-12-04', [1, 21, 22, 27, 43], [3, 4])
const archive = [newest, middle, oldest]

test('statistics count only the requested most recent draws and rank by frequency', () => {
  const stats = computeStats(archive, 2)

  assert.equal(stats.drawsAnalyzed, 2)
  assert.deepEqual(stats.mainNumbers[0], { number: 1, count: 2 })
  assert.deepEqual(stats.mainNumbers[1], { number: 4, count: 1 })
  assert.equal(stats.mainNumbers.length, 50)
  assert.equal(stats.euroNumbers.length, 12)
  assert.equal(stats.euroNumbers.find((item) => item.number === 3)?.count, 0)
  assert.equal(computeStats(archive, 0).drawsAnalyzed, 3)
})

test('a combination matches only when both main and euro numbers agree, in any order', () => {
  const result = findExactMatches(archive, [43, 22, 1, 27, 21], [2, 1])

  assert.equal(result.checkedDraws, 3)
  assert.deepEqual(result.exactMatches.map((match) => match.id), [3])
  assert.deepEqual(findExactMatches(archive, [1, 21, 22, 27, 43], [5, 6]).exactMatches, [])
})

test('paging reports whether more draws remain', () => {
  assert.deepEqual(pageOf(archive, 0, 2), { items: [newest, middle], page: 0, size: 2, total: 3, hasNext: true })
  assert.deepEqual(pageOf(archive, 1, 2), { items: [oldest], page: 1, size: 2, total: 3, hasNext: false })
})
