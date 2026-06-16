// Inkomen types
export type InkomenType = 'vast' | 'zzp'
export type StudieschuldType = 'geen' | 'oud' | 'nieuw'
export type WoningType = 'bestaand' | 'nieuwbouw'
export type EnergieLabelType = 'A+++' | 'A++' | 'A+' | 'A' | 'B' | 'C' | 'D' | 'onbekend'
export type HypotheekVorm = 'annuiteit' | 'lineair'

export interface ZZPInkomen {
  jaar1: number
  jaar2: number
  jaar3: number
  aantalJarenActief: 0 | 1 | 2 | 3
  conservatief: boolean
}

export interface Partner {
  actief: boolean
  inkomenType: InkomenType
  jaarinkomen: number
  zzp: ZZPInkomen
  leeftijd: number
}

export interface BestaandeWoning {
  actief: boolean
  verkoopprijs: number
  restHypotheek: number
  rentepercentage: number
  resterendeRentevastePeriode: number
  meenemen: boolean
}

export interface MaxHypotheekInput {
  partner1: Partner
  partner2: Partner
  studieschuld: number
  studieschuldType: StudieschuldType
  overigeSchulden: number // originele kredietlimiet
  spaargeld: number
  koopsom: number
  woningType: WoningType
  energieLabel: EnergieLabelType
  bestaandeWoning: BestaandeWoning
  werkelijkeRente: number
}

export interface MaxHypotheekResultaat {
  toetsinkomen: number
  toetsrente: number
  maxOpInkomen: number
  maxOpWoningwaarde: number
  maxHypotheek: number
  benodigdeHypotheek: number   // koopsom - eigen geld (wat je feitelijk moet lenen)
  isHaalbaar: boolean          // benodigde <= maximale hypotheek
  effectiefEigenGeld: number   // spaargeld + overwaarde
  nhgMogelijk: boolean
  nhgProvisie: number
  energieLabelBonus: number
  overwaarde: number | null
  eigenInbreng: number         // contant benodigd uit spaargeld (bijkomende kosten)
  resterendSpaargeld: number   // spaargeld over na aankoop
  spaargeldTekort: boolean
  bijkomendeKosten: BijkomendeKosten
  ovbVrijstelling: OVBVrijstelling
  doorstromerSplitsing: HypotheekSplitsing | null
  waarschuwingen: string[]
}

export interface BijkomendeKosten {
  ovb: number
  notaris: number
  taxatie: number
  advies: number
  nhgProvisie: number
  bankgarantie: number
  totaal: number
}

export interface OVBVrijstelling {
  partner1Vrijgesteld: boolean
  partner2Vrijgesteld: boolean
  vrijstellingBedrag: number
  toelichting: string
}

export interface HypotheekSplitsing {
  deel1Bedrag: number
  deel1Rente: number
  deel1LooptijdMaanden: number
  deel2Bedrag: number
  deel2Rente: number
  deel2LooptijdMaanden: number
  gecombineerdeMaandlast: number
  meeneemVoordeel: number
}

export interface MaandlastenInput {
  leenbedrag: number
  hypotheekvorm: HypotheekVorm
  rente: number
  renteperiodeJaren: number
  looptijdJaren: number
  wozWaarde: number
}

export interface MaandlastenResultaat {
  brutoMaandlastEersteMatand: number
  nettoMaandlastEersteMaand: number
  totaleRentekosten: number
  totaalBetaald: number
  hraVoordeel30jr: number
  eigenwoningforfaitJaar: number
  maandData: MaandDataPunt[]
}

export interface MaandDataPunt {
  maand: number
  jaar: number
  maandlast: number
  rente: number
  aflossing: number
  restschuld: number
  nettoMaandlast: number
}

export interface RenteScenario {
  label: string
  rente: number
  maandlast: number
  delta: number
  kleur: 'groen' | 'oranje' | 'rood'
  procentVanInkomen: number
}

export interface RenteTabel {
  nhg: Record<string, number>
  geen_nhg: Record<string, number>
  bijgewerktOp: string
}

export interface ScenarioConfig {
  label: string
  leenbedrag: number
  hypotheekvorm: HypotheekVorm
  rente: number
  renteperiodeJaren: number
  looptijdJaren: number
}
