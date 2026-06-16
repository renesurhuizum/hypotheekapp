// NIBUD woonquote-tabel 2026
// Bron: NIBUD financieringslastnormen 2026
// De woonquote geeft aan welk % van het bruto maandinkomen maximaal aan woonlasten besteed mag worden.
// Deze tabel is gebaseerd op het gecombineerde toetsinkomen (jaarinkomen / 12).
// Wijzigingen t.o.v. 2025: lichte verhoging lagere inkomensschijven door gedaald energiecomponent;
// hogere schijven vrijwel ongewijzigd.

interface NibudRij {
  inkomstVanaf: number
  inkomstTot: number
  // Woonquote per toetsrente-bandbreedte (%)
  woonquote: Record<number, number> // toetsrente -> woonquote %
}

// NIBUD 2026 tabel — financieringslastnormen
// Bron: https://www.nibud.nl/consumenten/wat-kan-ik-lenen/
const NIBUD_TABEL: NibudRij[] = [
  { inkomstVanaf: 0,      inkomstTot: 20000,    woonquote: { 4: 13, 5: 12, 6: 11 } },
  { inkomstVanaf: 20000,  inkomstTot: 25000,    woonquote: { 4: 17, 5: 16, 6: 15 } },
  { inkomstVanaf: 25000,  inkomstTot: 30000,    woonquote: { 4: 22, 5: 21, 6: 19 } },
  { inkomstVanaf: 30000,  inkomstTot: 35000,    woonquote: { 4: 25, 5: 24, 6: 22 } },
  { inkomstVanaf: 35000,  inkomstTot: 40000,    woonquote: { 4: 27, 5: 26, 6: 24 } },
  { inkomstVanaf: 40000,  inkomstTot: 45000,    woonquote: { 4: 28, 5: 27, 6: 25 } },
  { inkomstVanaf: 45000,  inkomstTot: 50000,    woonquote: { 4: 29, 5: 28, 6: 26 } },
  { inkomstVanaf: 50000,  inkomstTot: 60000,    woonquote: { 4: 30, 5: 29, 6: 27 } },
  { inkomstVanaf: 60000,  inkomstTot: 70000,    woonquote: { 4: 31, 5: 30, 6: 28 } },
  { inkomstVanaf: 70000,  inkomstTot: 80000,    woonquote: { 4: 32, 5: 31, 6: 29 } },
  { inkomstVanaf: 80000,  inkomstTot: 90000,    woonquote: { 4: 33, 5: 32, 6: 30 } },
  { inkomstVanaf: 90000,  inkomstTot: Infinity, woonquote: { 4: 34, 5: 33, 6: 31 } },
]

function zoekWoonquote(jaarinkomen: number, toetsrente: number): number {
  const rij = NIBUD_TABEL.find(r => jaarinkomen >= r.inkomstVanaf && jaarinkomen < r.inkomstTot)
    ?? NIBUD_TABEL[NIBUD_TABEL.length - 1]

  // Interpoleer tussen beschikbare toetsrentes
  const beschikbareRentes = Object.keys(rij.woonquote).map(Number).sort((a, b) => a - b)

  if (toetsrente <= beschikbareRentes[0]) {
    return rij.woonquote[beschikbareRentes[0]]
  }
  if (toetsrente >= beschikbareRentes[beschikbareRentes.length - 1]) {
    return rij.woonquote[beschikbareRentes[beschikbareRentes.length - 1]]
  }

  // Lineaire interpolatie
  for (let i = 0; i < beschikbareRentes.length - 1; i++) {
    const r1 = beschikbareRentes[i]
    const r2 = beschikbareRentes[i + 1]
    if (toetsrente >= r1 && toetsrente <= r2) {
      const t = (toetsrente - r1) / (r2 - r1)
      return rij.woonquote[r1] + t * (rij.woonquote[r2] - rij.woonquote[r1])
    }
  }

  return rij.woonquote[5] ?? 27
}

// Bereken max hypotheek op basis van inkomen (LTI)
export function berekenMaxOpInkomen(
  gecombineerdJaarinkomen: number,
  toetsrente: number,
  fictieveMaandlast: number // studieschuld + overige schulden per maand
): number {
  if (gecombineerdJaarinkomen <= 0) return 0

  const woonquote = zoekWoonquote(gecombineerdJaarinkomen, toetsrente) / 100
  const maxMaandlast = (gecombineerdJaarinkomen / 12) * woonquote

  // Fictieve lasten verlagen de beschikbare ruimte
  const beschikbareMaandlast = Math.max(0, maxMaandlast - fictieveMaandlast)

  // Bereken hoofdsom vanuit maandlast (annuïtaire formule omgekeerd)
  const r = toetsrente / 100 / 12
  const n = 30 * 12 // altijd 30 jaar toetsen
  if (r === 0) return beschikbareMaandlast * n

  const maxHypotheek = beschikbareMaandlast * ((Math.pow(1 + r, n) - 1) / (r * Math.pow(1 + r, n)))
  return Math.max(0, Math.round(maxHypotheek))
}
