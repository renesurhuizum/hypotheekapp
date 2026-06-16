import type { HypotheekVorm, MaandDataPunt, MaandlastenResultaat } from '@/types'

// Annuïtaire maandlast formule
export function berekenAnnuiteitMaandlast(
  hoofdsom: number,
  jaarrentePercent: number,
  looptijdJaren: number
): number {
  if (hoofdsom <= 0) return 0
  const r = jaarrentePercent / 100 / 12
  const n = looptijdJaren * 12
  if (r === 0) return hoofdsom / n
  return (hoofdsom * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1)
}

// Bereken de volledige maanddata voor een hypotheek
export function berekenMaandData(
  hoofdsom: number,
  jaarrentePercent: number,
  looptijdJaren: number,
  hypotheekvorm: HypotheekVorm
): MaandDataPunt[] {
  const data: MaandDataPunt[] = []
  const r = jaarrentePercent / 100 / 12
  const n = looptijdJaren * 12
  let restschuld = hoofdsom

  const vasteAflossing = hypotheekvorm === 'lineair' ? hoofdsom / n : 0
  const vasteAnnuiteitMaandlast = hypotheekvorm === 'annuiteit'
    ? berekenAnnuiteitMaandlast(hoofdsom, jaarrentePercent, looptijdJaren)
    : 0

  // HRA aftrekpercentage 2025
  const HRA_PERCENT = 0.3697
  const HRA_MAX_JAREN = 30

  for (let maand = 1; maand <= n; maand++) {
    const renteDeelMaand = restschuld * r
    let aflossing: number
    let maandlast: number

    if (hypotheekvorm === 'annuiteit') {
      maandlast = vasteAnnuiteitMaandlast
      aflossing = maandlast - renteDeelMaand
    } else {
      aflossing = vasteAflossing
      maandlast = aflossing + renteDeelMaand
    }

    // HRA: alleen eerste 30 jaar (360 maanden)
    const hraVoordeel = maand <= HRA_MAX_JAREN * 12
      ? renteDeelMaand * HRA_PERCENT
      : 0
    const nettoMaandlast = maandlast - hraVoordeel

    restschuld = Math.max(0, restschuld - aflossing)

    data.push({
      maand,
      jaar: Math.ceil(maand / 12),
      maandlast: Math.round(maandlast),
      rente: Math.round(renteDeelMaand),
      aflossing: Math.round(aflossing),
      restschuld: Math.round(restschuld),
      nettoMaandlast: Math.round(nettoMaandlast),
    })
  }

  return data
}

// Bereken volledige maandlasten resultaat
export function berekenMaandlasten(
  leenbedrag: number,
  jaarrentePercent: number,
  looptijdJaren: number,
  hypotheekvorm: HypotheekVorm,
  wozWaarde: number
): MaandlastenResultaat {
  const maandData = berekenMaandData(leenbedrag, jaarrentePercent, looptijdJaren, hypotheekvorm)

  const totaleRentekosten = maandData.reduce((sum, m) => sum + m.rente, 0)
  const totaalBetaald = maandData.reduce((sum, m) => sum + m.maandlast, 0)
  const hraVoordeel30jr = maandData
    .filter(m => m.jaar <= 30)
    .reduce((sum, m) => sum + (m.maandlast - m.nettoMaandlast), 0)

  // Eigenwoningforfait: 0.35% van WOZ-waarde per jaar (informatief)
  const eigenwoningforfaitJaar = wozWaarde * 0.0035

  return {
    brutoMaandlastEersteMatand: maandData[0]?.maandlast ?? 0,
    nettoMaandlastEersteMaand: maandData[0]?.nettoMaandlast ?? 0,
    totaleRentekosten: Math.round(totaleRentekosten),
    totaalBetaald: Math.round(totaalBetaald),
    hraVoordeel30jr: Math.round(hraVoordeel30jr),
    eigenwoningforfaitJaar: Math.round(eigenwoningforfaitJaar),
    maandData,
  }
}

// Toetsrente voor max-hypotheek berekening (AFM-norm 2025: minimaal 5%)
export function bepaalToetsrente(werkelijkeRente: number): number {
  return Math.max(5.0, werkelijkeRente)
}

// Kleurcodering op basis van maandlast als % van bruto maandinkomen
export function bepaalKleur(maandlast: number, brutoJaarinkomen: number): 'groen' | 'oranje' | 'rood' {
  const brutoMaandinkomen = brutoJaarinkomen / 12
  const percent = (maandlast / brutoMaandinkomen) * 100
  if (percent <= 35) return 'groen'
  if (percent <= 45) return 'oranje'
  return 'rood'
}

// Formatteer euro bedrag
export function formatEuro(bedrag: number): string {
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(bedrag)
}

// Formatteer percentage
export function formatPercent(value: number, decimalen = 2): string {
  return value.toFixed(decimalen).replace('.', ',') + '%'
}
