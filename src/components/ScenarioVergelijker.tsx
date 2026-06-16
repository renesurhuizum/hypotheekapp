import { useState, useMemo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip,
  ResponsiveContainer, Legend
} from 'recharts'
import type { MaxHypotheekInput, HypotheekVorm, ScenarioConfig } from '@/types'
import { berekenMaandlasten, berekenAnnuiteitMaandlast, formatEuro, formatPercent } from '@/utils/calculations'

interface Props {
  maxInput: MaxHypotheekInput
}

// ─── Scenario presets ──────────────────────────────────────────
interface Preset {
  naam: string
  label: string
  hypotheekvorm: HypotheekVorm
  renteperiodeJaren: number
  looptijdJaren: number
}

const PRESETS: Preset[] = [
  { naam: 'zekerheid', label: '🏛️ Zekerheid', hypotheekvorm: 'annuiteit', renteperiodeJaren: 20, looptijdJaren: 30 },
  { naam: 'standaard', label: '📊 Standaard', hypotheekvorm: 'annuiteit', renteperiodeJaren: 10, looptijdJaren: 30 },
  { naam: 'flexibel', label: '🔄 Flexibel', hypotheekvorm: 'annuiteit', renteperiodeJaren: 5, looptijdJaren: 30 },
  { naam: 'snel', label: '⚡ Snel aflossen', hypotheekvorm: 'lineair', renteperiodeJaren: 10, looptijdJaren: 20 },
]

// ─── Scenario invoer component ────────────────────────────────
function ScenarioInvoer({
  config, onChange, label, accentKleur
}: {
  config: ScenarioConfig
  onChange: (c: ScenarioConfig) => void
  label: string
  accentKleur: 'blauw' | 'paars'
}) {
  const accent = accentKleur === 'blauw'
    ? { title: 'text-blue-800', border: 'border-blue-200', activebtn: 'bg-blue-600 text-white border-blue-600', preset: 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100' }
    : { title: 'text-purple-800', border: 'border-purple-200', activebtn: 'bg-purple-600 text-white border-purple-600', preset: 'border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100' }

  return (
    <div className={`bg-white rounded-xl border ${accent.border} p-5`}>
      <h3 className={`font-semibold mb-3 ${accent.title}`}>{label}</h3>

      {/* Presets */}
      <div className="grid grid-cols-2 gap-1.5 mb-4">
        {PRESETS.map(p => (
          <button
            key={p.naam}
            onClick={() => onChange({ ...config, hypotheekvorm: p.hypotheekvorm, renteperiodeJaren: p.renteperiodeJaren, looptijdJaren: p.looptijdJaren })}
            className={`text-xs py-1.5 px-2 rounded-lg border transition-colors text-left ${accent.preset}`}
          >
            {p.label}
            <span className="block text-slate-400 font-normal">
              {p.hypotheekvorm === 'lineair' ? 'Lineair' : 'Annuïteit'} · {p.renteperiodeJaren}jr · {p.looptijdJaren}jr
            </span>
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {/* Leenbedrag */}
        <div>
          <label className="text-xs font-medium text-slate-600 block mb-1">Leenbedrag</label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">€</span>
            <input
              type="number"
              value={config.leenbedrag || ''}
              onChange={e => onChange({ ...config, leenbedrag: Number(e.target.value) || 0 })}
              className="w-full pl-7 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="350000"
            />
          </div>
        </div>

        {/* Hypotheekvorm */}
        <div>
          <label className="text-xs font-medium text-slate-600 block mb-1">Hypotheekvorm</label>
          <div className="grid grid-cols-2 gap-1">
            {(['annuiteit', 'lineair'] as HypotheekVorm[]).map(v => (
              <button
                key={v}
                onClick={() => onChange({ ...config, hypotheekvorm: v })}
                className={`py-1.5 text-xs rounded-lg border transition-colors ${
                  config.hypotheekvorm === v ? accent.activebtn : 'bg-white text-slate-600 border-slate-300 hover:border-blue-300'
                }`}
              >
                {v === 'annuiteit' ? 'Annuïteit' : 'Lineair'}
              </button>
            ))}
          </div>
        </div>

        {/* Rente */}
        <div>
          <label className="text-xs font-medium text-slate-600 block mb-1">Rente (%)</label>
          <input
            type="number"
            step="0.05"
            value={config.rente || ''}
            onChange={e => onChange({ ...config, rente: Number(e.target.value) || 0 })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="3.90"
          />
        </div>

        {/* Rentevaste periode */}
        <div>
          <label className="text-xs font-medium text-slate-600 block mb-1">Rentevaste periode</label>
          <select
            value={config.renteperiodeJaren}
            onChange={e => onChange({ ...config, renteperiodeJaren: Number(e.target.value) })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {[1, 5, 10, 15, 20, 30].map(j => (
              <option key={j} value={j}>{j} jaar vast</option>
            ))}
          </select>
        </div>

        {/* Looptijd */}
        <div>
          <label className="text-xs font-medium text-slate-600 block mb-1">
            Looptijd: {config.looptijdJaren} jaar
          </label>
          <input
            type="range"
            min="10"
            max="30"
            step="1"
            value={config.looptijdJaren}
            onChange={e => onChange({ ...config, looptijdJaren: Number(e.target.value) })}
            className="w-full accent-blue-600"
          />
        </div>
      </div>
    </div>
  )
}

// ─── Hulpfunctie: kleurklasse op % inkomen ────────────────────
function percKleur(perc: number | null): string {
  if (perc === null) return 'text-slate-700'
  if (perc <= 35) return 'text-green-700 font-medium'
  if (perc <= 45) return 'text-orange-600 font-medium'
  return 'text-red-700 font-medium'
}

// ─── Hoofdcomponent ───────────────────────────────────────────
export default function ScenarioVergelijker({ maxInput }: Props) {
  // Bereken benodigde hypotheek inline (zelfde aanpak als MaandlastenSimulator)
  const initialLeenbedrag = (() => {
    const ow = maxInput.bestaandeWoning.actief
      ? Math.max(0, maxInput.bestaandeWoning.verkoopprijs - maxInput.bestaandeWoning.restHypotheek)
      : 0
    const benodigd = Math.max(0, maxInput.koopsom - maxInput.spaargeld - ow)
    return benodigd > 0 ? benodigd : (maxInput.koopsom || 350_000)
  })()

  const [scenarioA, setScenarioA] = useState<ScenarioConfig>({
    label: 'Scenario A',
    leenbedrag: initialLeenbedrag,
    hypotheekvorm: 'annuiteit',
    rente: maxInput.werkelijkeRente || 3.90,
    renteperiodeJaren: 10,
    looptijdJaren: 30,
  })

  const [scenarioB, setScenarioB] = useState<ScenarioConfig>({
    label: 'Scenario B',
    leenbedrag: initialLeenbedrag,
    hypotheekvorm: 'annuiteit',
    rente: (maxInput.werkelijkeRente || 3.90) + 0.3,
    renteperiodeJaren: 20,
    looptijdJaren: 30,
  })

  const wozWaarde = maxInput.koopsom || scenarioA.leenbedrag

  const resultaatA = useMemo(
    () => berekenMaandlasten(scenarioA.leenbedrag, scenarioA.rente, scenarioA.looptijdJaren, scenarioA.hypotheekvorm, wozWaarde),
    [scenarioA, wozWaarde]
  )
  const resultaatB = useMemo(
    () => berekenMaandlasten(scenarioB.leenbedrag, scenarioB.rente, scenarioB.looptijdJaren, scenarioB.hypotheekvorm, wozWaarde),
    [scenarioB, wozWaarde]
  )

  // Restschuld ná rentevaste periode (realistisch: uit maanddata)
  const idxA = Math.min(scenarioA.renteperiodeJaren * 12 - 1, resultaatA.maandData.length - 1)
  const idxB = Math.min(scenarioB.renteperiodeJaren * 12 - 1, resultaatB.maandData.length - 1)
  const restschuldA = resultaatA.maandData[idxA]?.restschuld ?? scenarioA.leenbedrag
  const restschuldB = resultaatB.maandData[idxB]?.restschuld ?? scenarioB.leenbedrag

  // Maandlast bij herziening op restschuld (niet op origineel bedrag — dat klopt niet)
  const restLooptijdA = Math.max(1, scenarioA.looptijdJaren - scenarioA.renteperiodeJaren)
  const restLooptijdB = Math.max(1, scenarioB.looptijdJaren - scenarioB.renteperiodeJaren)
  const herzA1 = berekenAnnuiteitMaandlast(restschuldA, scenarioA.rente + 1, restLooptijdA)
  const herzB1 = berekenAnnuiteitMaandlast(restschuldB, scenarioB.rente + 1, restLooptijdB)
  const herzA2 = berekenAnnuiteitMaandlast(restschuldA, scenarioA.rente + 2, restLooptijdA)
  const herzB2 = berekenAnnuiteitMaandlast(restschuldB, scenarioB.rente + 2, restLooptijdB)

  // % van bruto inkomen (als inkomen bekend is in module 1)
  const jaarinkomen =
    (maxInput.partner1.actief ? maxInput.partner1.jaarinkomen : 0) +
    (maxInput.partner2.actief ? maxInput.partner2.jaarinkomen : 0)
  const maandinkomen = jaarinkomen / 12
  const percA = maandinkomen > 0 ? (resultaatA.brutoMaandlastEersteMatand / maandinkomen) * 100 : null
  const percB = maandinkomen > 0 ? (resultaatB.brutoMaandlastEersteMatand / maandinkomen) * 100 : null

  // Advies
  const advies = useMemo(() => {
    const adviezen: string[] = []

    if (resultaatA.totaleRentekosten < resultaatB.totaleRentekosten) {
      adviezen.push(`Scenario A bespaart ${formatEuro(resultaatB.totaleRentekosten - resultaatA.totaleRentekosten)} aan totale rentekosten over de volledige looptijd.`)
    } else if (resultaatB.totaleRentekosten < resultaatA.totaleRentekosten) {
      adviezen.push(`Scenario B bespaart ${formatEuro(resultaatA.totaleRentekosten - resultaatB.totaleRentekosten)} aan totale rentekosten over de volledige looptijd.`)
    }

    if (scenarioA.renteperiodeJaren < scenarioB.renteperiodeJaren) {
      adviezen.push(`Scenario A heeft een kortere rentevaste periode (${scenarioA.renteperiodeJaren} jaar). Bij herziening op +2% rente stijgt de maandlast naar ${formatEuro(Math.round(herzA2))}.`)
      adviezen.push(`Scenario B biedt ${scenarioB.renteperiodeJaren} jaar zekerheid. U betaalt meer per maand, maar bent beschermd tegen rentestijgingen.`)
    } else if (scenarioB.renteperiodeJaren < scenarioA.renteperiodeJaren) {
      adviezen.push(`Scenario B heeft een kortere rentevaste periode (${scenarioB.renteperiodeJaren} jaar). Bij herziening op +2% rente stijgt de maandlast naar ${formatEuro(Math.round(herzB2))}.`)
      adviezen.push(`Scenario A biedt ${scenarioA.renteperiodeJaren} jaar zekerheid.`)
    }

    if (scenarioA.hypotheekvorm !== scenarioB.hypotheekvorm) {
      adviezen.push(`Lineaire hypotheek: hogere startlast, maar snellere overwaarde-opbouw en lagere totale rentekosten.`)
    }

    if (percA !== null && percA > 40) {
      adviezen.push(`Let op: maandlast Scenario A is ${percA.toFixed(0)}% van uw bruto inkomen — boven de NIBUD-comfortgrens van ~35%.`)
    }
    if (percB !== null && percB > 40) {
      adviezen.push(`Let op: maandlast Scenario B is ${percB.toFixed(0)}% van uw bruto inkomen — boven de NIBUD-comfortgrens van ~35%.`)
    }

    return adviezen
  }, [resultaatA, resultaatB, scenarioA, scenarioB, herzA2, herzB2, percA, percB])

  // Vergelijkingstabel rijen
  type Rij = {
    label: string
    sublabel?: string
    a: string
    b: string
    winnaar: 'A' | 'B' | null
    aExtra?: string
    bExtra?: string
  }

  const rijen: Rij[] = [
    {
      label: 'Maandlast eerste maand (bruto)',
      a: formatEuro(resultaatA.brutoMaandlastEersteMatand),
      b: formatEuro(resultaatB.brutoMaandlastEersteMatand),
      winnaar: resultaatA.brutoMaandlastEersteMatand < resultaatB.brutoMaandlastEersteMatand ? 'A' : resultaatB.brutoMaandlastEersteMatand < resultaatA.brutoMaandlastEersteMatand ? 'B' : null,
    },
    {
      label: 'Maandlast eerste maand (netto)',
      sublabel: 'Na hypotheekrenteaftrek',
      a: formatEuro(resultaatA.nettoMaandlastEersteMaand),
      b: formatEuro(resultaatB.nettoMaandlastEersteMaand),
      winnaar: resultaatA.nettoMaandlastEersteMaand < resultaatB.nettoMaandlastEersteMaand ? 'A' : resultaatB.nettoMaandlastEersteMaand < resultaatA.nettoMaandlastEersteMaand ? 'B' : null,
    },
    ...(maandinkomen > 0 ? [{
      label: '% van bruto inkomen',
      sublabel: '≤35% groen · ≤45% oranje · >45% rood',
      a: percA !== null ? `${percA.toFixed(1)}%` : '—',
      b: percB !== null ? `${percB.toFixed(1)}%` : '—',
      aExtra: percA !== null ? percKleur(percA) : '',
      bExtra: percB !== null ? percKleur(percB) : '',
      winnaar: (percA !== null && percB !== null) ? (percA < percB ? 'A' : percB < percA ? 'B' : null) : null,
    } as Rij] : []),
    {
      label: 'Restschuld na rentevaste periode',
      sublabel: `A: na ${scenarioA.renteperiodeJaren}jr · B: na ${scenarioB.renteperiodeJaren}jr`,
      a: formatEuro(restschuldA),
      b: formatEuro(restschuldB),
      winnaar: restschuldA < restschuldB ? 'A' : restschuldB < restschuldA ? 'B' : null,
    },
    {
      label: 'Maandlast na herziening (+1% rente)',
      sublabel: 'Op restschuld na rentevaste periode',
      a: formatEuro(Math.round(herzA1)),
      b: formatEuro(Math.round(herzB1)),
      winnaar: herzA1 < herzB1 ? 'A' : herzB1 < herzA1 ? 'B' : null,
    },
    {
      label: 'Maandlast na herziening (+2% rente)',
      sublabel: 'Op restschuld na rentevaste periode',
      a: formatEuro(Math.round(herzA2)),
      b: formatEuro(Math.round(herzB2)),
      winnaar: herzA2 < herzB2 ? 'A' : herzB2 < herzA2 ? 'B' : null,
    },
    {
      label: 'Totale rentekosten',
      a: formatEuro(resultaatA.totaleRentekosten),
      b: formatEuro(resultaatB.totaleRentekosten),
      winnaar: resultaatA.totaleRentekosten < resultaatB.totaleRentekosten ? 'A' : resultaatB.totaleRentekosten < resultaatA.totaleRentekosten ? 'B' : null,
    },
    {
      label: 'Totaal betaald (rente + aflossing)',
      a: formatEuro(resultaatA.totaalBetaald),
      b: formatEuro(resultaatB.totaalBetaald),
      winnaar: resultaatA.totaalBetaald < resultaatB.totaalBetaald ? 'A' : resultaatB.totaalBetaald < resultaatA.totaalBetaald ? 'B' : null,
    },
    {
      label: 'HRA voordeel (30 jaar)',
      a: formatEuro(resultaatA.hraVoordeel30jr),
      b: formatEuro(resultaatB.hraVoordeel30jr),
      winnaar: resultaatA.hraVoordeel30jr > resultaatB.hraVoordeel30jr ? 'A' : resultaatB.hraVoordeel30jr > resultaatA.hraVoordeel30jr ? 'B' : null,
    },
    {
      label: 'Rentevaste periode',
      a: `${scenarioA.renteperiodeJaren} jaar`,
      b: `${scenarioB.renteperiodeJaren} jaar`,
      winnaar: null,
    },
  ]

  // BarChart data
  const chartData = [
    {
      naam: 'Bruto (1e maand)',
      A: resultaatA.brutoMaandlastEersteMatand,
      B: resultaatB.brutoMaandlastEersteMatand,
    },
    {
      naam: 'Netto (1e maand)',
      A: resultaatA.nettoMaandlastEersteMaand,
      B: resultaatB.nettoMaandlastEersteMaand,
    },
    {
      naam: `Na herziening +2%`,
      A: Math.round(herzA2),
      B: Math.round(herzB2),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Scenario invoer */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ScenarioInvoer config={scenarioA} onChange={setScenarioA} label="Scenario A" accentKleur="blauw" />
        <ScenarioInvoer config={scenarioB} onChange={setScenarioB} label="Scenario B" accentKleur="paars" />
      </div>

      {/* Visuele vergelijking */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold text-slate-700 text-sm mb-1">Visuele Vergelijking</h3>
        <p className="text-xs text-slate-400 mb-4">Maandlasten — bruto, netto en worst-case herziening</p>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={chartData} barCategoryGap="30%" barGap={4}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="naam" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `€${(v / 1000).toFixed(0)}k`} axisLine={false} tickLine={false} />
            <ChartTooltip formatter={(v) => formatEuro(Number(v))} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="A" name="Scenario A" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            <Bar dataKey="B" name="Scenario B" fill="#a855f7" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Vergelijkingstabel */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="grid grid-cols-3 bg-slate-50 border-b border-slate-200">
          <div className="p-4 text-sm font-medium text-slate-500"></div>
          <div className="p-4 text-center">
            <span className="font-semibold text-blue-700">Scenario A</span>
            <p className="text-xs text-slate-400 mt-0.5">
              {scenarioA.hypotheekvorm === 'annuiteit' ? 'Annuïteit' : 'Lineair'} · {formatPercent(scenarioA.rente)} · {scenarioA.renteperiodeJaren}jr vast
            </p>
          </div>
          <div className="p-4 text-center">
            <span className="font-semibold text-purple-700">Scenario B</span>
            <p className="text-xs text-slate-400 mt-0.5">
              {scenarioB.hypotheekvorm === 'annuiteit' ? 'Annuïteit' : 'Lineair'} · {formatPercent(scenarioB.rente)} · {scenarioB.renteperiodeJaren}jr vast
            </p>
          </div>
        </div>

        {rijen.map((rij, i) => (
          <div key={i} className={`grid grid-cols-3 border-b border-slate-100 ${i % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}`}>
            <div className="p-3">
              <p className="text-sm text-slate-700">{rij.label}</p>
              {rij.sublabel && <p className="text-xs text-slate-400 mt-0.5">{rij.sublabel}</p>}
            </div>
            <div className={`p-3 text-sm text-center ${rij.winnaar === 'A' ? 'text-green-700 bg-green-50 font-semibold' : (rij.aExtra || 'text-slate-700')}`}>
              {rij.a} {rij.winnaar === 'A' && '✓'}
            </div>
            <div className={`p-3 text-sm text-center ${rij.winnaar === 'B' ? 'text-green-700 bg-green-50 font-semibold' : (rij.bExtra || 'text-slate-700')}`}>
              {rij.b} {rij.winnaar === 'B' && '✓'}
            </div>
          </div>
        ))}
      </div>

      {/* Analyse */}
      {advies.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
          <h3 className="font-semibold text-blue-800 mb-3">📊 Analyse</h3>
          <ul className="space-y-2">
            {advies.map((a, i) => (
              <li key={i} className="text-sm text-blue-700 flex gap-2">
                <span className="flex-shrink-0 text-blue-400">•</span>
                {a}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
