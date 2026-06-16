import { berekenAnnuiteitMaandlast } from './calculations'
import type { BestaandeWoning, HypotheekSplitsing } from '@/types'

// Bereken overwaarde van bestaande woning
export function berekenOverwaarde(woning: BestaandeWoning): number {
  return woning.verkoopprijs - woning.restHypotheek
}

// Bereken hypotheek-splitsing bij meenemen
// Deel 1: bestaande lening meegenomen op oud tarief
// Deel 2: extra benodigde lening op huidig tarief
export function berekenHypotheekSplitsing(
  woning: BestaandeWoning,
  benodigd: number, // totaal benodigde hypotheek voor nieuwe woning
  nieuwRente: number,
  nieuweLooptijdJaren: number
): HypotheekSplitsing {
  const deel1Bedrag = Math.min(woning.restHypotheek, benodigd)
  const deel2Bedrag = Math.max(0, benodigd - deel1Bedrag)

  const deel1LooptijdMaanden = woning.resterendeRentevastePeriode * 12
  const deel2LooptijdMaanden = nieuweLooptijdJaren * 12

  // Maandlast deel 1: oud tarief, VOLLEDIGE nieuwe looptijd voor aflossing
  // "Meenemen" betekent: de RENTE is vast voor resterendeRentevastePeriode, daarna herziening.
  // De AFLOSSING loopt gewoon door over de nieuwe looptijd (bijv. 30 jaar) — net als deel 2.
  const maandlastDeel1 = berekenAnnuiteitMaandlast(deel1Bedrag, woning.rentepercentage, nieuweLooptijdJaren)

  // Maandlast deel 2: nieuw tarief, volledige looptijd
  const maandlastDeel2 = deel2Bedrag > 0
    ? berekenAnnuiteitMaandlast(deel2Bedrag, nieuwRente, nieuweLooptijdJaren)
    : 0

  const gecombineerdeMaandlast = Math.round(maandlastDeel1 + maandlastDeel2)

  // Voordeel berekening: verschil in rentekosten over resterende rentevaste periode
  const renteVerschil = (nieuwRente - woning.rentepercentage) / 100
  const meeneemVoordeel = renteVerschil > 0
    ? Math.round(renteVerschil * deel1Bedrag * woning.resterendeRentevastePeriode)
    : 0

  return {
    deel1Bedrag: Math.round(deel1Bedrag),
    deel1Rente: woning.rentepercentage,
    deel1LooptijdMaanden,
    deel2Bedrag: Math.round(deel2Bedrag),
    deel2Rente: nieuwRente,
    deel2LooptijdMaanden,
    gecombineerdeMaandlast,
    meeneemVoordeel,
  }
}
