import { useMemo } from 'react'
import type { MaxHypotheekInput } from '@/types'
import { berekenAnnuiteitMaandlast, bepaalToetsrente, formatEuro, formatPercent, bepaalKleur } from '@/utils/calculations'
import { berekenMaxOpInkomen } from '@/utils/nibud'
import { berekenZZPToetsinkomen } from '@/utils/zzp'

interface Props {
  maxInput: MaxHypotheekInput
}

function KleurBadge({ kleur }: { kleur: 'groen' | 'oranje' | 'rood' }) {
  const stijl = {
    groen: 'bg-green-100 text-green-800 border-green-200',
    oranje: 'bg-orange-100 text-orange-800 border-orange-200',
    rood: 'bg-red-100 text-red-800 border-red-200',
  }[kleur]
  const label = { groen: '✅ Comfortabel', oranje: '⚠️ Krap', rood: '🔴 Risicovol' }[kleur]
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${stijl}`}>{label}</span>
  )
}

export default function RisicoAnalyse({ maxInput }: Props) {
  const { partner1, partner2, koopsom, werkelijkeRente } = maxInput

  // Bepaal toetsinkomen
  const inkomen1 = useMemo(() => {
    if (!partner1.actief) return 0
    if (partner1.inkomenType === 'zzp') return berekenZZPToetsinkomen(partner1.zzp).toetsinkomen
    return partner1.jaarinkomen
  }, [partner1])

  const inkomen2 = useMemo(() => {
    if (!partner2.actief) return 0
    if (partner2.inkomenType === 'zzp') return berekenZZPToetsinkomen(partner2.zzp).toetsinkomen
    return partner2.jaarinkomen
  }, [partner2])

  const totaalInkomen = inkomen1 + inkomen2

  // Basis: max hypotheek berekend in module 1, of gebruik koopsom als benadering
  const basishypotheek = koopsom

  // Huidige maandlast
  const huidigeMaandlast = berekenAnnuiteitMaandlast(basishypotheek, werkelijkeRente, 30)

  // Rente-stijgingsscenario's bij herziening
  const renteScenarios = useMemo(() => {
    return [0, 1, 2, 3].map(stijging => {
      const nieuweRente = werkelijkeRente + stijging
      const maandlast = berekenAnnuiteitMaandlast(basishypotheek, nieuweRente, 30)
      const procentVanInkomen = totaalInkomen > 0 ? (maandlast / (totaalInkomen / 12)) * 100 : 0
      const kleur = bepaalKleur(maandlast, totaalInkomen)
      return {
        label: stijging === 0 ? 'Huidig tarief' : `Rente +${stijging}%`,
        rente: nieuweRente,
        maandlast: Math.round(maandlast),
        delta: Math.round(maandlast - huidigeMaandlast),
        kleur,
        procentVanInkomen,
      }
    })
  }, [basishypotheek, werkelijkeRente, totaalInkomen, huidigeMaandlast])

  // Inkomensdaling scenario's
  const inkomensScenarios = useMemo(() => {
    if (totaalInkomen === 0) return []

    return [
      { label: 'Volledig inkomen', inkomen: totaalInkomen },
      { label: 'Inkomen -20%', inkomen: totaalInkomen * 0.8 },
      { label: 'Alleen partner 1', inkomen: inkomen1 },
      { label: 'Alleen partner 2', inkomen: inkomen2 },
    ].filter(s => s.inkomen > 0).map(s => {
      const procentVanInkomen = (huidigeMaandlast / (s.inkomen / 12)) * 100
      return {
        ...s,
        procentVanInkomen,
        kleur: bepaalKleur(huidigeMaandlast, s.inkomen),
        maxHypotheekOpInkomen: berekenMaxOpInkomen(s.inkomen, bepaalToetsrente(werkelijkeRente), 0),
      }
    })
  }, [totaalInkomen, inkomen1, inkomen2, huidigeMaandlast, werkelijkeRente])

  // Woningwaarde-scenario's (restschuld na 5, 10, 15 jaar)
  const waardescenarios = useMemo(() => {
    if (basishypotheek === 0) return []

    const restnaJaar = (jaren: number) => {
      let schuld = basishypotheek
      const r = werkelijkeRente / 100 / 12
      const maandlast = berekenAnnuiteitMaandlast(basishypotheek, werkelijkeRente, 30)
      for (let m = 0; m < jaren * 12; m++) {
        const rente = schuld * r
        schuld -= Math.max(0, maandlast - rente)
      }
      return Math.round(Math.max(0, schuld))
    }

    return [5, 10, 15].flatMap(jaren => {
      const restSchuld = restnaJaar(jaren)
      return [-10, -20].map(pct => {
        const woning = koopsom * (1 + pct / 100)
        const onderwater = restSchuld > woning
        return {
          jaren,
          pct,
          restSchuld,
          woningWaarde: Math.round(woning),
          onderwater,
          verschil: Math.round(woning - restSchuld),
        }
      })
    })
  }, [basishypotheek, koopsom, werkelijkeRente])

  // Comfortgrens-berekening: bij welke rente wordt het rood?
  const comfortgrensRente = useMemo(() => {
    if (totaalInkomen === 0 || basishypotheek === 0) return null
    for (let r = werkelijkeRente; r <= 15; r += 0.1) {
      const ml = berekenAnnuiteitMaandlast(basishypotheek, r, 30)
      const pct = (ml / (totaalInkomen / 12)) * 100
      if (pct > 45) return Math.round(r * 10) / 10
    }
    return null
  }, [basishypotheek, totaalInkomen, werkelijkeRente])

  if (basishypotheek === 0 || totaalInkomen === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
        <p className="text-slate-500">Vul eerst uw inkomen en koopsom in bij <strong>Max Hypotheek</strong> om de risico-analyse te zien.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Comfortgrens */}
      {comfortgrensRente && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center gap-3">
          <span className="text-2xl">🎯</span>
          <div>
            <p className="font-medium text-blue-800">Comfortgrens</p>
            <p className="text-sm text-blue-700">
              Bij een rente van <strong>{formatPercent(comfortgrensRente)}</strong> wordt uw maandlast meer dan 45% van uw bruto inkomen (risicovol).
              U heeft ruimte voor een rentestijging van <strong>+{formatPercent(comfortgrensRente - werkelijkeRente)}</strong>.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Rente-scenario's */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-800 mb-1">Rentestijging bij Herziening</h3>
          <p className="text-xs text-slate-500 mb-4">Hypotheek: {formatEuro(basishypotheek)} — Huidig tarief: {formatPercent(werkelijkeRente)}</p>
          <div className="space-y-3">
            {renteScenarios.map(s => (
              <div key={s.label} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100">
                <div>
                  <p className="text-sm font-medium text-slate-700">{s.label} ({formatPercent(s.rente)})</p>
                  <p className="text-xs text-slate-500">{s.procentVanInkomen.toFixed(1)}% van bruto maandinkomen</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-slate-800">{formatEuro(s.maandlast)}/mnd</p>
                  {s.delta > 0 && <p className="text-xs text-red-600">+{formatEuro(s.delta)}/mnd</p>}
                  <KleurBadge kleur={s.kleur} />
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-3">Kleur: ≤35% = groen, 35-45% = oranje, &gt;45% = rood van bruto maandinkomen</p>
        </div>

        {/* Inkomen-scenario's */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-800 mb-1">Inkomensdaling</h3>
          <p className="text-xs text-slate-500 mb-4">Maandlast bij huidig tarief: {formatEuro(Math.round(huidigeMaandlast))}</p>
          <div className="space-y-3">
            {inkomensScenarios.map(s => (
              <div key={s.label} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-700">{s.label}</p>
                  <KleurBadge kleur={s.kleur} />
                </div>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-xs text-slate-500">
                    Inkomen: {formatEuro(s.inkomen)}/jr — Maandlast = {s.procentVanInkomen.toFixed(1)}% van inkomen
                  </p>
                  <p className="text-xs text-slate-600">Max: {formatEuro(s.maxHypotheekOpInkomen)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Woningwaarde scenario's */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold text-slate-800 mb-1">Woningwaarde Daling</h3>
        <p className="text-xs text-slate-500 mb-4">
          Huidige koopsom: {formatEuro(koopsom)}. Rood = hypotheek hoger dan woningwaarde ("onder water").
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-2 text-slate-500 font-medium">Situatie</th>
                <th className="text-right py-2 text-slate-500 font-medium">Na 5 jaar</th>
                <th className="text-right py-2 text-slate-500 font-medium">Na 10 jaar</th>
                <th className="text-right py-2 text-slate-500 font-medium">Na 15 jaar</th>
              </tr>
            </thead>
            <tbody>
              {[-10, -20].map(pct => (
                <tr key={pct} className="border-b border-slate-100">
                  <td className="py-3 text-slate-700 font-medium">Waarde {pct}%</td>
                  {[5, 10, 15].map(jaren => {
                    const s = waardescenarios.find(x => x.jaren === jaren && x.pct === pct)
                    if (!s) return <td key={jaren} className="py-3 text-right">—</td>
                    return (
                      <td key={jaren} className={`py-3 text-right ${s.onderwater ? 'text-red-600 font-medium' : 'text-green-700'}`}>
                        {s.onderwater ? '⚠️ ' : ''}
                        {s.verschil >= 0 ? '+' : ''}{formatEuro(s.verschil)}
                        <br />
                        <span className="text-xs text-slate-400">Woning: {formatEuro(s.woningWaarde)}</span>
                      </td>
                    )
                  })}
                </tr>
              ))}
              <tr>
                <td className="py-3 text-slate-500 text-xs">Restschuld</td>
                {[5, 10, 15].map(jaren => {
                  const s = waardescenarios.find(x => x.jaren === jaren && x.pct === -10)
                  return (
                    <td key={jaren} className="py-3 text-right text-xs text-slate-400">
                      {s ? formatEuro(s.restSchuld) : '—'}
                    </td>
                  )
                })}
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-400 mt-2">
          "Onder water" betekent: de hypotheekschuld is hoger dan de woningwaarde. Dit beperkt de mogelijkheid om te verhuizen of te herfinancieren.
        </p>
      </div>
    </div>
  )
}
