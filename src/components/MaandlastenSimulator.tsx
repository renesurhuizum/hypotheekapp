import { useState, useMemo } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as ChartTooltip,
  Legend, ResponsiveContainer, AreaChart, Area
} from 'recharts'
import type { MaxHypotheekInput, HypotheekVorm } from '@/types'
import { berekenMaandlasten, formatEuro, formatPercent } from '@/utils/calculations'
import { berekenHypotheekSplitsing, berekenOverwaarde } from '@/utils/doorstromer'

interface Props {
  maxInput: MaxHypotheekInput
}

function Tooltip({ tekst }: { tekst: string }) {
  return (
    <span className="group relative inline-block ml-1 cursor-help">
      <span className="text-slate-400 text-xs border border-slate-300 rounded-full w-4 h-4 inline-flex items-center justify-center">?</span>
      <span className="absolute z-10 bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block bg-slate-800 text-white text-xs rounded px-2 py-1 w-64 leading-tight shadow-lg">
        {tekst}
      </span>
    </span>
  )
}

// Grafiek data reduceren naar jaarlijkse punten
function jaarData(maandData: ReturnType<typeof berekenMaandlasten>['maandData']) {
  return maandData
    .filter(m => m.maand % 12 === 0 || m.maand === 1)
    .map(m => ({
      jaar: m.jaar,
      restschuld: m.restschuld,
      bruto: m.maandlast,
      netto: m.nettoMaandlast,
    }))
}

export default function MaandlastenSimulator({ maxInput }: Props) {
  const initialLeenbedrag = (() => {
    const ow = maxInput.bestaandeWoning.actief
      ? Math.max(0, maxInput.bestaandeWoning.verkoopprijs - maxInput.bestaandeWoning.restHypotheek)
      : 0
    const benodigd = Math.max(0, maxInput.koopsom - maxInput.spaargeld - ow)
    return benodigd > 0 ? benodigd : (maxInput.koopsom || 0)
  })()

  const [leenbedrag, setLeenbedrag] = useState(initialLeenbedrag)
  const [hypotheekvorm, setHypotheekvorm] = useState<HypotheekVorm>('annuiteit')
  const [rente, setRente] = useState(maxInput.werkelijkeRente || 3.90)
  const [looptijdJaren, setLooptijdJaren] = useState(30)
  const [wozWaarde, setWozWaarde] = useState(maxInput.koopsom || 0)

  const resultaat = useMemo(
    () => berekenMaandlasten(leenbedrag, rente, looptijdJaren, hypotheekvorm, wozWaarde),
    [leenbedrag, rente, looptijdJaren, hypotheekvorm, wozWaarde]
  )

  const grafiekData = useMemo(() => jaarData(resultaat.maandData), [resultaat.maandData])

  // Gesplitste hypotheek berekening (doorstromer die hypotheek meeneemt)
  const splitsing = useMemo(() => {
    const bw = maxInput.bestaandeWoning
    if (!bw.actief || !bw.meenemen || !bw.rentepercentage) return null
    const overwaarde = berekenOverwaarde(bw)
    const effectiefEigenGeld = maxInput.spaargeld + Math.max(0, overwaarde)
    const benodigdeHypotheek = Math.max(0, maxInput.koopsom - effectiefEigenGeld)
    if (benodigdeHypotheek <= 0) return null
    return berekenHypotheekSplitsing(bw, benodigdeHypotheek, maxInput.werkelijkeRente, 30)
  }, [maxInput])

  return (
    <div className="space-y-6">

    {/* Gesplitste hypotheek banner — alleen zichtbaar bij doorstromer met meenemen */}
    {splitsing && (
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
        <div className="flex items-start gap-3">
          <span className="text-blue-500 text-lg mt-0.5">⚡</span>
          <div className="flex-1">
            <h3 className="font-semibold text-blue-800 text-sm mb-1">Gesplitste hypotheek — uw werkelijke maandlast</h3>
            <p className="text-xs text-blue-600 mb-3">
              U neemt een deel van uw bestaande hypotheek mee op het oude tarief. De maandlast hieronder is de <strong>gecombineerde</strong> last van beide delen.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <div className="bg-white rounded-lg border border-blue-200 p-3">
                <p className="text-xs text-blue-500 font-medium uppercase tracking-wide">Deel 1 — Meegenomen</p>
                <p className="font-bold text-blue-900 text-lg mt-1">{formatEuro(splitsing.deel1Bedrag)}</p>
                <p className="text-xs text-blue-600 mt-0.5">
                  {formatPercent(splitsing.deel1Rente)} rente · vast nog {splitsing.deel1LooptijdMaanden / 12} jr
                </p>
                <p className="text-xs text-blue-400 mt-0.5">Daarna herziening naar marktrente</p>
              </div>
              <div className="bg-white rounded-lg border border-blue-200 p-3">
                <p className="text-xs text-blue-500 font-medium uppercase tracking-wide">Deel 2 — Nieuw</p>
                <p className="font-bold text-blue-900 text-lg mt-1">{formatEuro(splitsing.deel2Bedrag)}</p>
                <p className="text-xs text-blue-600 mt-0.5">
                  {formatPercent(splitsing.deel2Rente)} · actueel tarief
                </p>
              </div>
              <div className="bg-blue-600 rounded-lg p-3 text-white">
                <p className="text-xs font-medium uppercase tracking-wide opacity-80">Gecombineerde maandlast</p>
                <p className="font-bold text-2xl mt-1">{formatEuro(splitsing.gecombineerdeMaandlast)}</p>
                <p className="text-xs opacity-80 mt-0.5">Eerste maand (bruto)</p>
              </div>
            </div>
            {splitsing.meeneemVoordeel > 0 && (
              <p className="text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2 mt-3">
                💰 Geschat voordeel van meenemen: {formatEuro(splitsing.meeneemVoordeel)} over de resterende rentevaste periode
              </p>
            )}
            <p className="text-xs text-blue-500 mt-3">
              ↓ Gebruik de simulator hieronder om de individuele delen of hypothetische scenario's door te rekenen.
            </p>
          </div>
        </div>
      </div>
    )}

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Invoer */}
      <div className="space-y-5">
        <section className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-800 mb-4">Hypotheek Configuratie</h2>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">
                Leenbedrag
                <Tooltip tekst="Vul het gewenste hypotheekbedrag in. Gebruik Module 1 (Max Hypotheek) om uw maximum te bepalen." />
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">€</span>
                <input type="number" value={leenbedrag || ''}
                  onChange={e => setLeenbedrag(Number(e.target.value) || 0)}
                  className="w-full pl-7 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="350000" />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Hypotheekvorm</label>
              <div className="grid grid-cols-2 gap-2">
                {(['annuiteit', 'lineair'] as HypotheekVorm[]).map(vorm => (
                  <button key={vorm}
                    onClick={() => setHypotheekvorm(vorm)}
                    className={`py-2 px-3 rounded-lg text-sm border transition-colors ${
                      hypotheekvorm === vorm
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-600 border-slate-300 hover:border-blue-300'
                    }`}>
                    {vorm === 'annuiteit' ? 'Annuïteit' : 'Lineair'}
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                {hypotheekvorm === 'annuiteit'
                  ? 'Vaste maandlast — rentedeel daalt, aflossing stijgt'
                  : 'Vaste aflossing — maandlast daalt elke maand'}
              </p>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">
                Rente (%)
                <Tooltip tekst="Werkelijke rente die u betaalt. Verschilt van de toetsrente (minimum 5%) die gebruikt wordt voor de max-hypotheek berekening." />
              </label>
              <input type="number" step="0.05" value={rente || ''}
                onChange={e => setRente(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="3.90" />
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Looptijd: {looptijdJaren} jaar</label>
              <input type="range" min="10" max="30" step="1" value={looptijdJaren}
                onChange={e => setLooptijdJaren(Number(e.target.value))}
                className="w-full accent-blue-600" />
              <div className="flex justify-between text-xs text-slate-400">
                <span>10 jaar</span><span>30 jaar</span>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">
                WOZ-waarde
                <Tooltip tekst="Gemeente-waarde van de woning. Gebruikt voor eigenwoningforfait (0,35%/jaar). Indicatief; volledige WOZ bepaalt uw aanslag." />
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">€</span>
                <input type="number" value={wozWaarde || ''}
                  onChange={e => setWozWaarde(Number(e.target.value) || 0)}
                  className="w-full pl-7 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="350000" />
              </div>
            </div>
          </div>
        </section>

        {/* Eigenwoningforfait info */}
        {wozWaarde > 0 && (
          <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 text-xs text-slate-500">
            <strong className="text-slate-700">Eigenwoningforfait (informatief)</strong>
            <p className="mt-1">0,35% × {formatEuro(wozWaarde)} = {formatEuro(resultaat.eigenwoningforfaitJaar)}/jaar</p>
            <p className="mt-1">Dit verlaagt uw netto HRA-voordeel. De netto maandlast hierboven houdt hier geen rekening mee — dit wordt apart verrekend via uw belastingaangifte.</p>
          </div>
        )}
      </div>

      {/* Resultaten */}
      <div className="space-y-5">
        {/* Maandlasten */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-700 text-sm uppercase tracking-wide mb-4">Maandlasten</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
              <p className="text-xs text-blue-600 font-medium uppercase tracking-wide">Bruto maandlast</p>
              <p className="text-2xl font-bold text-blue-800 mt-1">{formatEuro(resultaat.brutoMaandlastEersteMatand)}</p>
              <p className="text-xs text-blue-600 mt-1">Eerste maand</p>
            </div>
            <div className="bg-green-50 border border-green-200 rounded-xl p-4">
              <p className="text-xs text-green-600 font-medium uppercase tracking-wide">Netto maandlast</p>
              <p className="text-2xl font-bold text-green-800 mt-1">{formatEuro(resultaat.nettoMaandlastEersteMaand)}</p>
              <p className="text-xs text-green-600 mt-1">Na hypotheekrenteaftrek</p>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Totale rentekosten</span>
              <span className="font-medium">{formatEuro(resultaat.totaleRentekosten)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Totaal betaald (rente + aflossing)</span>
              <span className="font-medium">{formatEuro(resultaat.totaalBetaald)}</span>
            </div>
            <div className="flex justify-between text-green-700">
              <span>
                HRA voordeel (30 jaar)
                <Tooltip tekst="Totaal voordeel hypotheekrenteaftrek over 30 jaar. Aftrek geldt maximaal 30 jaar, belastingpercentage 36,97% (2025)." />
              </span>
              <span className="font-medium">-{formatEuro(resultaat.hraVoordeel30jr)}</span>
            </div>
            <div className="flex justify-between font-semibold pt-1 border-t border-slate-200">
              <span>Netto totaalkosten</span>
              <span>{formatEuro(resultaat.totaalBetaald - resultaat.hraVoordeel30jr)}</span>
            </div>
          </div>
        </div>

        {/* Grafiek: Resterende schuld */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-700 text-sm mb-4">Resterende Schuld Over Tijd</h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={grafiekData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="jaar" tick={{ fontSize: 11 }} tickFormatter={v => `Jaar ${v}`} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `€${(v / 1000).toFixed(0)}k`} />
              <ChartTooltip formatter={(v) => formatEuro(Number(v))} labelFormatter={l => `Jaar ${l}`} />
              <Area type="monotone" dataKey="restschuld" stroke="#3b82f6" fill="#dbeafe"
                name="Resterende schuld" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Grafiek: Maandlast verloop */}
        {hypotheekvorm === 'lineair' && (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="font-semibold text-slate-700 text-sm mb-4">Maandlast Verloop (Lineair)</h3>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={grafiekData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="jaar" tick={{ fontSize: 11 }} tickFormatter={v => `Jaar ${v}`} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `€${v}`} />
                <ChartTooltip formatter={(v) => formatEuro(Number(v))} labelFormatter={l => `Jaar ${l}`} />
                <Legend />
                <Line type="monotone" dataKey="bruto" stroke="#3b82f6" name="Bruto" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="netto" stroke="#22c55e" name="Netto" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* HRA info */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-700">
          <strong>Hypotheekrenteaftrek ({formatPercent(36.97, 2)})</strong>
          <p className="mt-1">
            Maximaal {30} jaar aftrekbaar. Rente over {leenbedrag > 0 ? `${formatEuro(leenbedrag)}` : 'het geleende bedrag'} geeft een belastingvoordeel van gemiddeld {leenbedrag > 0 ? formatEuro(resultaat.hraVoordeel30jr / (looptijdJaren * 12)) : '—'}/maand over de looptijd.
          </p>
        </div>
      </div>
    </div>
    </div>
  )
}
