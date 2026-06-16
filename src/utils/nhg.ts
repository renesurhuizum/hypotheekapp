import type { EnergieLabelType, WoningType } from '@/types'

// NHG grenzen 2026
// Bron: Stichting Waarborgfonds Eigen Woningen (WEW), ingegaan 1 januari 2026
// Grens verhoogd op basis van CBS-woningprijsindex 2025
export const NHG_GRENS_BESTAAND = 450_000
export const NHG_GRENS_NIEUWBOUW = 477_000
export const NHG_PROVISIE_PERCENT = 0.006 // 0,6% (ongewijzigd)

// Energielabel-bonus (verhoogt LTV-ceiling voor duurzame woningen)
const ENERGIELABEL_BONUS: Record<EnergieLabelType, number> = {
  'A+++': 20_000,
  'A++': 15_000,
  'A+': 10_000,
  'A': 5_000,
  'B': 0,
  'C': 0,
  'D': 0,
  'onbekend': 0,
}

export function getNhgGrens(woningType: WoningType): number {
  return woningType === 'nieuwbouw' ? NHG_GRENS_NIEUWBOUW : NHG_GRENS_BESTAAND
}

export function isNhgMogelijk(hypotheekBedrag: number, woningType: WoningType): boolean {
  return hypotheekBedrag <= getNhgGrens(woningType)
}

export function berekenNhgProvisie(hypotheekBedrag: number): number {
  return Math.round(hypotheekBedrag * NHG_PROVISIE_PERCENT)
}

export function getEnergieLabelBonus(label: EnergieLabelType): number {
  return ENERGIELABEL_BONUS[label] ?? 0
}

// Max hypotheek op basis van woningwaarde (LTV = 100% + eventuele energielabel-bonus)
// De bonus verhoogt de ceiling, maar het totaal mag nooit boven taxatiewaarde + bonus uitkomen.
export function berekenMaxOpWoningwaarde(
  koopsom: number,
  energieLabel: EnergieLabelType,
  taxatiewaarde?: number
): number {
  const effectieveWaarde = taxatiewaarde ?? koopsom
  const bonus = getEnergieLabelBonus(energieLabel)
  // LTV 100% van koopsom + bonus, maar nooit meer dan taxatiewaarde + bonus
  const maxLtv = effectieveWaarde + bonus
  return Math.round(Math.min(koopsom + bonus, maxLtv))
}
