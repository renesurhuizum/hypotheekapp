import { useState } from 'react'
import type { RenteTabel } from '@/types'

// Ingebakken indicatieve rente-tabel (bijgewerkt maart 2026)
// Bron: indicatief o.b.v. markttarieven grote NL banken (ING, Rabobank, ABN AMRO, Obvion)
// ECB-beleidsrente verlaagd naar ~2,25% in H2 2025 → hypotheekrentes gedaald t.o.v. 2025
// Gebruiker kan altijd handmatig overschrijven
const RENTE_TABEL: RenteTabel = {
  nhg: {
    '1': 3.55,
    '5': 3.35,
    '10': 3.45,
    '15': 3.60,
    '20': 3.70,
    '30': 3.85,
  },
  geen_nhg: {
    '1': 3.75,
    '5': 3.55,
    '10': 3.65,
    '15': 3.80,
    '20': 3.90,
    '30': 4.00,
  },
  bijgewerktOp: '2026-03-17',
}

export function useRentes() {
  const [tabel] = useState<RenteTabel>(RENTE_TABEL)

  function getRente(renteperiodeJaren: number, nhg: boolean): number {
    const bron = nhg ? tabel.nhg : tabel.geen_nhg
    return bron[String(renteperiodeJaren)] ?? (nhg ? 3.90 : 4.10)
  }

  return { tabel, getRente }
}
