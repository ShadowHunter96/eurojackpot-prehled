import { useState, type FormEvent } from 'react'
import type { CombinationResult, Draw } from '../types'
import { NumberBall } from './NumberBall'

type CombinationCheckerProps = {
  drawCount: number
  onCheck: (mainNumbers: number[], euroNumbers: number[]) => Promise<CombinationResult>
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('cs-CZ', { dateStyle: 'medium' }).format(new Date(`${value}T12:00:00`))
}

function NumberInputs({
  label,
  count,
  max,
  values,
  onChange,
  variant,
}: {
  label: string
  count: number
  max: number
  values: Array<number | ''>
  onChange: (index: number, value: number | '') => void
  variant: 'main' | 'euro'
}) {
  return (
    <fieldset className="number-input-group">
      <legend>{label}</legend>
      <div className="number-input-row">
        {Array.from({ length: count }, (_, index) => (
          <label className={`number-input-wrap number-input-${variant}`} key={index}>
            <span className="sr-only">{label}, číslo {index + 1}</span>
            <input
              type="number"
              min={1}
              max={max}
              value={values[index]}
              onChange={(event) => onChange(index, event.target.value === '' ? '' : Number(event.target.value))}
              placeholder="—"
              aria-label={`${label}, číslo ${index + 1}`}
            />
          </label>
        ))}
      </div>
      <span className="input-hint">Rozsah 1–{max} · bez opakování</span>
    </fieldset>
  )
}

function MatchingDraw({ draw }: { draw: Draw }) {
  return (
    <div className="match-row">
      <div>
        <strong>{formatDate(draw.drawDate)}</strong>
        <span>Historická shoda · tah #{draw.id}</span>
      </div>
      <div className="match-numbers">
        {draw.mainNumbers.map((number) => <NumberBall key={`m-${number}`} value={number} size="small" />)}
        <span className="number-separator" />
        {draw.euroNumbers.map((number) => <NumberBall key={`e-${number}`} value={number} variant="euro" size="small" />)}
      </div>
    </div>
  )
}

export function CombinationChecker({ drawCount, onCheck }: CombinationCheckerProps) {
  const [mainNumbers, setMainNumbers] = useState<Array<number | ''>>(['', '', '', '', ''])
  const [euroNumbers, setEuroNumbers] = useState<Array<number | ''>>(['', ''])
  const [result, setResult] = useState<CombinationResult | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setResult(null)
    const main = mainNumbers.filter((value): value is number => value !== '')
    const euro = euroNumbers.filter((value): value is number => value !== '')
    if (main.length !== 5 || euro.length !== 2) {
      setError('Vyplň všech 5 hlavních čísel a obě Euro čísla.')
      return
    }
    if (main.some((number) => number < 1 || number > 50) || euro.some((number) => number < 1 || number > 12)) {
      setError('Hlavní čísla musí být 1–50 a Euro čísla 1–12.')
      return
    }
    if (new Set(main).size !== 5 || new Set(euro).size !== 2) {
      setError('V každé skupině zadej různá čísla.')
      return
    }
    if (!drawCount) {
      setError('Archiv losování je zatím prázdný, není co kontrolovat.')
      return
    }

    setLoading(true)
    try {
      const checked = await onCheck(main, euro)
      setResult(checked)
    } catch (checkError) {
      setError(checkError instanceof Error ? checkError.message : 'Kombinaci se nepodařilo zkontrolovat.')
    } finally {
      setLoading(false)
    }
  }

  const updateMain = (index: number, value: number | '') => {
    setMainNumbers((current) => current.map((item, itemIndex) => itemIndex === index ? value : item))
  }
  const updateEuro = (index: number, value: number | '') => {
    setEuroNumbers((current) => current.map((item, itemIndex) => itemIndex === index ? value : item))
  }

  return (
    <div className="checker-content">
      <p className="checker-intro">Zadej tiket a ověř, jestli přesně tato kombinace už v uložené historii padla.</p>
      <form onSubmit={submit}>
        <NumberInputs label="Hlavní čísla" count={5} max={50} values={mainNumbers} onChange={updateMain} variant="main" />
        <NumberInputs label="Euro čísla" count={2} max={12} values={euroNumbers} onChange={updateEuro} variant="euro" />
        {error && <p className="inline-error" role="alert">{error}</p>}
        <button className="button button-primary check-button" type="submit" disabled={loading}>
          {loading ? 'Kontroluji archiv…' : 'Zkontrolovat kombinaci'} <span aria-hidden="true">→</span>
        </button>
      </form>

      {result && (
        <div className={`check-result ${result.exactMatches.length ? 'check-result-found' : 'check-result-not-found'}`} aria-live="polite">
          <div className="check-result-heading">
            <span className="check-result-icon">{result.exactMatches.length ? '✓' : '–'}</span>
            <div>
              <strong>{result.exactMatches.length ? 'Tato kombinace už padla' : 'Přesná kombinace nenalezena'}</strong>
              <span>Prověřeno {result.checkedDraws} archivovaných tahů</span>
            </div>
          </div>
          {result.exactMatches.map((draw) => <MatchingDraw key={draw.id} draw={draw} />)}
        </div>
      )}

      <div className="odds-note">
        <span className="odds-note-icon">i</span>
        <p><strong>Četnost nezvyšuje šanci.</strong> Každá platná kombinace má v dalším tahu stejnou pravděpodobnost jackpotu: 1 ku 139&nbsp;838&nbsp;160. Statistiky popisují pouze minulá losování.</p>
      </div>
    </div>
  )
}
