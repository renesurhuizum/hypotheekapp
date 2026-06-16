import { useMemo, useState } from 'react'
import type {
  MaxHypotheekInput, MaxHypotheekResultaat, BijkomendeKosten, OVBVrijstelling, HypotheekSplitsing
} from '@/types'
import { bepaalToetsrente, formatEuro, formatPercent } from '@/utils/calculations'
import { berekenMaxOpInkomen } from '@/utils/nibud'
import {
  berekenMaxOpWoningwaarde, berekenNhgProvisie, getEnergieLabelBonus,
  getNhgGrens
} from '@/utils/nhg'
import { berekenZZPToetsinkomen } from '@/utils/zzp'
import { berekenHypotheekSplitsing, berekenOverwaarde } from '@/utils/doorstromer'

// ─── Helper: Tooltip ───────────────────────────────────────────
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

// ─── Helper: invoerveld ────────────────────────────────────────
function Veld({
  label, tooltip, children
}: { label: string; tooltip?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-slate-700">
        {label}{tooltip && <Tooltip tekst={tooltip} />}
      </label>
      {children}
    </div>
  )
}

function EuroInput({
  value, onChange, placeholder = '0'
}: { value: number; onChange: (v: number) => void; placeholder?: string }) {
  return (
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">€</span>
      <input
        type="number"
        value={value || ''}
        onChange={e => onChange(Number(e.target.value) || 0)}
        placeholder={placeholder}
        className="w-full pl-7 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      />
    </div>
  )
}

function Select<T extends string>({
  value, onChange, options
}: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value as T)}
      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
    >
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
}

// ─── Helper: InkomenBerekener ──────────────────────────────────
function InkomenBerekener({ onUseValue }: { onUseValue: (jaarloon: number) => void }) {
  const [open, setOpen] = useState(false)
  const [maandloon, setMaandloon] = useState(0)
  const [vakantiegeldPct, setVakantiegeldPct] = useState(8)
  const [bonus, setBonus] = useState(0)

  const berekend = Math.round((maandloon * 12) * (1 + vakantiegeldPct / 100) + bonus)

  function gebruik() {
    onUseValue(berekend)
    setOpen(false)
  }

  return (
    <div className="mt-1">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="text-xs text-blue-600 hover:text-blue-800 underline underline-offset-2"
      >
        {open ? 'Verbergen ▲' : 'Bereken vanuit maandloon ▼'}
      </button>
      {open && (
        <div className="mt-2 bg-blue-50 border border-blue-200 rounded-lg p-3 space-y-2">
          <p className="text-xs text-slate-500 font-medium">Jaarloon berekenen</p>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-xs text-slate-600">Maandloon (bruto)</label>
              <div className="relative mt-0.5">
                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 text-xs">€</span>
                <input
                  type="number"
                  value={maandloon || ''}
                  onChange={e => setMaandloon(Number(e.target.value) || 0)}
                  placeholder="4000"
                  className="w-full pl-5 pr-2 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-600">Vakantiegeld %</label>
              <div className="relative mt-0.5">
                <input
                  type="number"
                  value={vakantiegeldPct}
                  onChange={e => setVakantiegeldPct(Number(e.target.value) || 0)}
                  className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 text-xs">%</span>
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-600">Jaarbonus</label>
              <div className="relative mt-0.5">
                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 text-xs">€</span>
                <input
                  type="number"
                  value={bonus || ''}
                  onChange={e => setBonus(Number(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full pl-5 pr-2 py-1.5 border border-slate-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-sm font-semibold text-slate-800">
              Bruto jaarloon: <span className="text-blue-700">€{berekend.toLocaleString('nl-NL')}</span>
            </span>
            <button
              type="button"
              onClick={gebruik}
              disabled={berekend === 0}
              className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Gebruik dit bedrag
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Berekening ────────────────────────────────────────────────
function berekenResultaat(input: MaxHypotheekInput): MaxHypotheekResultaat {
  const { partner1, partner2, studieschuld, studieschuldType, overigeSchulden,
    spaargeld, koopsom, woningType, energieLabel, bestaandeWoning, werkelijkeRente } = input

  const waarschuwingen: string[] = []

  // Toetsinkomen bepalen
  let inkomen1 = 0
  if (partner1.actief) {
    if (partner1.inkomenType === 'zzp') {
      const r = berekenZZPToetsinkomen(partner1.zzp)
      inkomen1 = r.toetsinkomen
      if (r.waarschuwing) waarschuwingen.push(`Partner 1: ${r.waarschuwing}`)
    } else {
      inkomen1 = partner1.jaarinkomen
    }
  }

  let inkomen2 = 0
  if (partner2.actief) {
    if (partner2.inkomenType === 'zzp') {
      const r = berekenZZPToetsinkomen(partner2.zzp)
      inkomen2 = r.toetsinkomen
      if (r.waarschuwing) waarschuwingen.push(`Partner 2: ${r.waarschuwing}`)
    } else {
      inkomen2 = partner2.jaarinkomen
    }
  }

  const toetsinkomen = inkomen1 + inkomen2

  // Fictieve lasten studieschuld
  let fictieveMaandlast = 0
  if (studieschuldType === 'oud') {
    fictieveMaandlast += studieschuld * 0.0045
  } else if (studieschuldType === 'nieuw') {
    fictieveMaandlast += studieschuld * 0.0035
  }

  // Fictieve lasten overige schulden (2% van originele limiet per maand)
  fictieveMaandlast += overigeSchulden * 0.02

  // Toetsrente (AFM minimum 5%)
  const toetsrente = bepaalToetsrente(werkelijkeRente)

  // Max op basis van inkomen
  const maxOpInkomen = berekenMaxOpInkomen(toetsinkomen, toetsrente, fictieveMaandlast)

  // Max op basis van woningwaarde
  const energieLabelBonus = getEnergieLabelBonus(energieLabel)
  const maxOpWoningwaarde = berekenMaxOpWoningwaarde(koopsom, energieLabel)

  let maxHypotheek = Math.min(maxOpInkomen, maxOpWoningwaarde)

  // Overwaarde bestaande woning — eerder berekend, zodat NHG-check het feitelijke leenbedrag kent
  let overwaarde: number | null = null
  let doorstromerSplitsing: HypotheekSplitsing | null = null

  if (bestaandeWoning.actief) {
    overwaarde = berekenOverwaarde(bestaandeWoning)
    if (overwaarde < 0) {
      waarschuwingen.push(`Let op: de huidige woning staat 'onder water'. Restschuld van ${formatEuro(Math.abs(overwaarde))} moet worden meegenomen.`)
    }
  }

  // Effectief eigen geld + benodigde hypotheek — nodig voor correcte NHG-check
  const effectiefEigenGeld = spaargeld + Math.max(0, overwaarde ?? 0)
  const benodigdeHypotheek = Math.max(0, koopsom - effectiefEigenGeld)

  // NHG: mogelijk als koopsom ÉN feitelijk geleend bedrag beiden ≤ NHG-grens
  // Belangrijk: toetsen op benodigdeHypotheek, NIET op maxHypotheek (bank-plafond)
  const nhgGrens = getNhgGrens(woningType)
  const nhgMogelijk = benodigdeHypotheek > 0 && koopsom <= nhgGrens && benodigdeHypotheek <= nhgGrens
  const nhgProvisie = nhgMogelijk ? berekenNhgProvisie(benodigdeHypotheek) : 0

  // OVB startersvrijstelling (partner 2 inactief = enkel koper)
  const OVB_LEEFTIJDSGRENS = 35
  const OVB_WONINGGRENS = 510_000
  const partner1Vrijgesteld = partner1.leeftijd < OVB_LEEFTIJDSGRENS && koopsom <= OVB_WONINGGRENS
  const partner2Vrijgesteld = partner2.actief
    ? partner2.leeftijd < OVB_LEEFTIJDSGRENS && koopsom <= OVB_WONINGGRENS
    : true // niet relevant bij enkel koper

  let vrijstellingBedrag = 0
  let vrijstellingToelichting = ''
  if (!partner2.actief) {
    // Enkel koper
    if (partner1Vrijgesteld) {
      vrijstellingBedrag = koopsom * 0.02
      vrijstellingToelichting = 'Partner 1 < 35 jaar en woning ≤ €510.000 — volledige OVB-vrijstelling'
    } else {
      vrijstellingToelichting = partner1.leeftijd >= OVB_LEEFTIJDSGRENS
        ? 'Partner 1 is 35 jaar of ouder — geen startersvrijstelling'
        : `Woning boven €${OVB_WONINGGRENS.toLocaleString('nl-NL')} — geen vrijstelling`
    }
  } else if (partner1Vrijgesteld && partner2Vrijgesteld) {
    vrijstellingBedrag = koopsom * 0.02
    vrijstellingToelichting = 'Beide partners < 35 jaar en woning ≤ €510.000 — volledige vrijstelling OVB'
  } else if (partner1Vrijgesteld || partner2Vrijgesteld) {
    vrijstellingBedrag = koopsom * 0.01 // 50%
    vrijstellingToelichting = `Alleen ${partner1Vrijgesteld ? 'partner 1' : 'partner 2'} < 35 jaar — vrijstelling voor 50% (eigen aandeel)`
  } else {
    vrijstellingToelichting = 'Geen startersvrijstelling — beiden 35 jaar of ouder, of woning boven €510.000'
  }

  const ovbBedrag = Math.max(0, koopsom * 0.02 - vrijstellingBedrag)
  const ovbVrijstelling: OVBVrijstelling = {
    partner1Vrijgesteld,
    partner2Vrijgesteld,
    vrijstellingBedrag,
    toelichting: vrijstellingToelichting,
  }

  // Bijkomende kosten — bankgarantie is TIJDELIJK, telt NIET mee in totaal
  const bijkomendeKosten: BijkomendeKosten = {
    ovb: Math.round(ovbBedrag),
    notaris: 1_500,
    taxatie: 800,
    advies: 2_500,
    nhgProvisie,
    bankgarantie: Math.round(koopsom * 0.10), // tijdelijk depot, apart getoond
    totaal: 0,
  }
  bijkomendeKosten.totaal = bijkomendeKosten.ovb + bijkomendeKosten.notaris +
    bijkomendeKosten.taxatie + bijkomendeKosten.advies + bijkomendeKosten.nhgProvisie
  // Bankgarantie bewust NIET in totaal — is een tijdelijk depot dat teruggestort wordt

  // Haalbaar als benodigde hypotheek past binnen het bank-plafond
  const isHaalbaar = koopsom > 0 && benodigdeHypotheek <= maxHypotheek

  if (koopsom > 0 && !isHaalbaar && maxHypotheek > 0) {
    waarschuwingen.push(`Financieringstekort: u heeft ${formatEuro(benodigdeHypotheek)} nodig maar kunt maximaal ${formatEuro(maxHypotheek)} lenen. Tekort: ${formatEuro(benodigdeHypotheek - maxHypotheek)}.`)
  }

  // Doorstromer splitsing op benodigdeHypotheek (niet maxHypotheek)
  if (bestaandeWoning.actief && bestaandeWoning.meenemen && benodigdeHypotheek > 0) {
    doorstromerSplitsing = berekenHypotheekSplitsing(
      bestaandeWoning,
      benodigdeHypotheek,
      werkelijkeRente,
      30
    )
  }

  // Eigeninbreng = wat je contant uit spaargeld nodig hebt (alleen bijkomende kosten bij haalbare aankoop)
  const eigenInbreng = isHaalbaar
    ? bijkomendeKosten.totaal
    : bijkomendeKosten.totaal + (benodigdeHypotheek - maxHypotheek)

  const resterendSpaargeld = effectiefEigenGeld - eigenInbreng
  const spaargeldTekort = resterendSpaargeld < 0

  if (spaargeldTekort) {
    waarschuwingen.push(`Onvoldoende eigen geld. Benodigd: ${formatEuro(eigenInbreng)}. Beschikbaar: ${formatEuro(effectiefEigenGeld)}. Tekort: ${formatEuro(Math.abs(resterendSpaargeld))}.`)
  }

  return {
    toetsinkomen,
    toetsrente,
    maxOpInkomen,
    maxOpWoningwaarde,
    maxHypotheek,
    benodigdeHypotheek,
    isHaalbaar,
    effectiefEigenGeld,
    nhgMogelijk,
    nhgProvisie,
    energieLabelBonus,
    overwaarde,
    eigenInbreng,
    resterendSpaargeld,
    spaargeldTekort,
    bijkomendeKosten,
    ovbVrijstelling,
    doorstromerSplitsing,
    waarschuwingen,
  }
}

// ─── Resultaatkaart ────────────────────────────────────────────
function ResultaatKaart({
  label, bedrag, kleur = 'default', sublabel
}: { label: string; bedrag: number | string; kleur?: 'groen' | 'blauw' | 'oranje' | 'rood' | 'default'; sublabel?: string }) {
  const kleurClass = {
    groen: 'bg-green-50 border-green-200 text-green-800',
    blauw: 'bg-blue-50 border-blue-200 text-blue-800',
    oranje: 'bg-orange-50 border-orange-200 text-orange-800',
    rood: 'bg-red-50 border-red-200 text-red-800',
    default: 'bg-slate-50 border-slate-200 text-slate-800',
  }[kleur]

  return (
    <div className={`border rounded-xl p-4 ${kleurClass}`}>
      <p className="text-xs font-medium uppercase tracking-wide opacity-70">{label}</p>
      <p className="text-2xl font-bold mt-1">
        {typeof bedrag === 'number' ? formatEuro(bedrag) : bedrag}
      </p>
      {sublabel && <p className="text-xs mt-1 opacity-70">{sublabel}</p>}
    </div>
  )
}

// ─── Hoofdcomponent ────────────────────────────────────────────
interface Props {
  input: MaxHypotheekInput
  onChange: (input: MaxHypotheekInput) => void
}

export default function MaxHypotheek({ input, onChange }: Props) {
  const resultaat = useMemo(() => berekenResultaat(input), [input])

  function updatePartner1(patch: Partial<typeof input.partner1>) {
    onChange({ ...input, partner1: { ...input.partner1, ...patch } })
  }
  function updatePartner2(patch: Partial<typeof input.partner2>) {
    onChange({ ...input, partner2: { ...input.partner2, ...patch } })
  }
  function updateBestaandeWoning(patch: Partial<typeof input.bestaandeWoning>) {
    onChange({ ...input, bestaandeWoning: { ...input.bestaandeWoning, ...patch } })
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* ─── Invoerformulier ─── */}
      <div className="space-y-6">
        {/* Partner 1 */}
        <section className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-800 mb-4">Partner 1 — Inkomen</h2>
          <div className="grid grid-cols-2 gap-4">
            <Veld label="Type dienstverband">
              <Select
                value={input.partner1.inkomenType}
                onChange={v => updatePartner1({ inkomenType: v })}
                options={[
                  { value: 'vast', label: 'Vast dienstverband' },
                  { value: 'zzp', label: 'ZZP / Zelfstandige' },
                ]}
              />
            </Veld>
            <Veld label="Leeftijd" tooltip="Relevant voor OVB-startersvrijstelling (< 35 jaar)">
              <input
                type="number"
                value={input.partner1.leeftijd || ''}
                onChange={e => updatePartner1({ leeftijd: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="30"
              />
            </Veld>
          </div>

          {input.partner1.inkomenType === 'vast' ? (
            <div className="mt-4">
              <Veld label="Bruto jaarinkomen" tooltip="Uw totale bruto salaris per jaar inclusief vakantiegeld">
                <EuroInput value={input.partner1.jaarinkomen} onChange={v => updatePartner1({ jaarinkomen: v })} />
              </Veld>
              <InkomenBerekener onUseValue={v => updatePartner1({ jaarinkomen: v })} />
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Veld label="Jaren actief als ZZP" tooltip="Hoeveel jaar bent u al ZZP'er?">
                  <Select
                    value={String(input.partner1.zzp.aantalJarenActief) as '0' | '1' | '2' | '3'}
                    onChange={v => updatePartner1({ zzp: { ...input.partner1.zzp, aantalJarenActief: Number(v) as 0 | 1 | 2 | 3 } })}
                    options={[
                      { value: '0', label: '< 1 jaar' },
                      { value: '1', label: '1 jaar' },
                      { value: '2', label: '2 jaar' },
                      { value: '3', label: '3+ jaar' },
                    ]}
                  />
                </Veld>
                <Veld label="Berekening" tooltip="Conservatief = laagste van 3 jaar; Standaard = 3-jaarsgemiddelde">
                  <Select
                    value={input.partner1.zzp.conservatief ? 'conservatief' : 'gemiddelde'}
                    onChange={v => updatePartner1({ zzp: { ...input.partner1.zzp, conservatief: v === 'conservatief' } })}
                    options={[
                      { value: 'gemiddelde', label: '3-jaarsgemiddelde' },
                      { value: 'conservatief', label: 'Conservatief (laagste jaar)' },
                    ]}
                  />
                </Veld>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3].map(jr => (
                  input.partner1.zzp.aantalJarenActief >= jr && (
                    <Veld key={jr} label={`Jaar ${jr} (bruto)`}>
                      <EuroInput
                        value={jr === 1 ? input.partner1.zzp.jaar1 : jr === 2 ? input.partner1.zzp.jaar2 : input.partner1.zzp.jaar3}
                        onChange={v => updatePartner1({ zzp: { ...input.partner1.zzp, [`jaar${jr}`]: v } })}
                      />
                    </Veld>
                  )
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Partner 2 */}
        <section className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-800">Partner 2 — Inkomen</h2>
            <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={input.partner2.actief}
                onChange={e => updatePartner2({ actief: e.target.checked })}
                className="rounded"
              />
              Toevoegen
            </label>
          </div>

          {input.partner2.actief && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Veld label="Type dienstverband">
                  <Select
                    value={input.partner2.inkomenType}
                    onChange={v => updatePartner2({ inkomenType: v })}
                    options={[
                      { value: 'vast', label: 'Vast dienstverband' },
                      { value: 'zzp', label: 'ZZP / Zelfstandige' },
                    ]}
                  />
                </Veld>
                <Veld label="Leeftijd" tooltip="Relevant voor OVB-startersvrijstelling (< 35 jaar)">
                  <input
                    type="number"
                    value={input.partner2.leeftijd || ''}
                    onChange={e => updatePartner2({ leeftijd: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="30"
                  />
                </Veld>
              </div>
              {input.partner2.inkomenType === 'vast' ? (
                <div>
                  <Veld label="Bruto jaarinkomen">
                    <EuroInput value={input.partner2.jaarinkomen} onChange={v => updatePartner2({ jaarinkomen: v })} />
                  </Veld>
                  <InkomenBerekener onUseValue={v => updatePartner2({ jaarinkomen: v })} />
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Veld label="Jaren actief">
                      <Select
                        value={String(input.partner2.zzp.aantalJarenActief) as '0' | '1' | '2' | '3'}
                        onChange={v => updatePartner2({ zzp: { ...input.partner2.zzp, aantalJarenActief: Number(v) as 0 | 1 | 2 | 3 } })}
                        options={[
                          { value: '0', label: '< 1 jaar' },
                          { value: '1', label: '1 jaar' },
                          { value: '2', label: '2 jaar' },
                          { value: '3', label: '3+ jaar' },
                        ]}
                      />
                    </Veld>
                    <Veld label="Berekening">
                      <Select
                        value={input.partner2.zzp.conservatief ? 'conservatief' : 'gemiddelde'}
                        onChange={v => updatePartner2({ zzp: { ...input.partner2.zzp, conservatief: v === 'conservatief' } })}
                        options={[
                          { value: 'gemiddelde', label: '3-jaarsgemiddelde' },
                          { value: 'conservatief', label: 'Conservatief' },
                        ]}
                      />
                    </Veld>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[1, 2, 3].map(jr => (
                      input.partner2.zzp.aantalJarenActief >= jr && (
                        <Veld key={jr} label={`Jaar ${jr}`}>
                          <EuroInput
                            value={jr === 1 ? input.partner2.zzp.jaar1 : jr === 2 ? input.partner2.zzp.jaar2 : input.partner2.zzp.jaar3}
                            onChange={v => updatePartner2({ zzp: { ...input.partner2.zzp, [`jaar${jr}`]: v } })}
                          />
                        </Veld>
                      )
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
          {!input.partner2.actief && (
            <p className="text-sm text-slate-400 italic">Niet actief — vink aan om een tweede inkomen toe te voegen</p>
          )}
        </section>

        {/* Schulden & spaargeld */}
        <section className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-800 mb-4">Schulden & Spaargeld</h2>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Veld label="Studieschuld (oorspronkelijk bedrag)" tooltip="Het totaal dat u oorspronkelijk bij DUO hebt geleend — niet het openstaande saldo. Geldverstrekkers berekenen de fictieve last over het originele bedrag: oud stelsel 0,45%/mnd, nieuw stelsel 0,35%/mnd.">
                <EuroInput value={input.studieschuld} onChange={v => onChange({ ...input, studieschuld: v })} />
              </Veld>
              <Veld label="Type studieschuld" tooltip="Oud stelsel (voor 2015): 0,45%/maand. Nieuw stelsel (2015+): 0,35%/maand van de originele schuld.">
                <Select
                  value={input.studieschuldType}
                  onChange={v => onChange({ ...input, studieschuldType: v })}
                  options={[
                    { value: 'geen', label: 'Geen studieschuld' },
                    { value: 'oud', label: 'Oud stelsel (pre-2015)' },
                    { value: 'nieuw', label: 'Nieuw stelsel (2015+)' },
                  ]}
                />
              </Veld>
            </div>
            <Veld label="Overige schulden (originele kredietlimiet)"
              tooltip="Originele limiet van leningen, creditcard of BKR-registraties. Niet de restschuld. Telt als 2%/maand fictieve last.">
              <EuroInput value={input.overigeSchulden} onChange={v => onChange({ ...input, overigeSchulden: v })} />
            </Veld>
            <Veld label="Eigen geld / spaargeld" tooltip="Beschikbaar voor aankoop. Bankgarantie (10% koopsom) is tijdelijk nodig.">
              <EuroInput value={input.spaargeld} onChange={v => onChange({ ...input, spaargeld: v })} />
            </Veld>
          </div>
        </section>

        {/* Woning */}
        <section className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-semibold text-slate-800 mb-4">Gewenste Woning</h2>
          <div className="space-y-4">
            <Veld label="Koopsom" tooltip="De vraagprijs of verwachte aankoopprijs van de woning">
              <EuroInput value={input.koopsom} onChange={v => onChange({ ...input, koopsom: v })} />
            </Veld>
            <div className="grid grid-cols-2 gap-4">
              <Veld label="Type woning">
                <Select
                  value={input.woningType}
                  onChange={v => onChange({ ...input, woningType: v })}
                  options={[
                    { value: 'bestaand', label: 'Bestaande woning' },
                    { value: 'nieuwbouw', label: 'Nieuwbouw' },
                  ]}
                />
              </Veld>
              <Veld label="Energielabel" tooltip="Een beter label geeft recht op extra leenruimte (A+++ = €20.000 extra)">
                <Select
                  value={input.energieLabel}
                  onChange={v => onChange({ ...input, energieLabel: v })}
                  options={[
                    { value: 'onbekend', label: 'Onbekend' },
                    { value: 'A+++', label: 'A+++ (+€20.000)' },
                    { value: 'A++', label: 'A++ (+€15.000)' },
                    { value: 'A+', label: 'A+ (+€10.000)' },
                    { value: 'A', label: 'A (+€5.000)' },
                    { value: 'B', label: 'B' },
                    { value: 'C', label: 'C' },
                    { value: 'D', label: 'D' },
                  ]}
                />
              </Veld>
            </div>
            <Veld label="Werkelijke rente (%)" tooltip="Actueel rentetarief (raadpleeg uw bank). De toetsrente voor max-hypotheek is altijd minimaal 5% (AFM-norm).">
              <input
                type="number"
                step="0.05"
                value={input.werkelijkeRente || ''}
                onChange={e => onChange({ ...input, werkelijkeRente: Number(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="3.90"
              />
            </Veld>
          </div>
        </section>

        {/* Bestaande woning */}
        <section className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-800">Bestaande Woning</h2>
            <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={input.bestaandeWoning.actief}
                onChange={e => updateBestaandeWoning({ actief: e.target.checked })}
                className="rounded"
              />
              Ik heb al een woning
            </label>
          </div>

          {input.bestaandeWoning.actief ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Veld label="Verwachte verkoopprijs">
                  <EuroInput value={input.bestaandeWoning.verkoopprijs}
                    onChange={v => updateBestaandeWoning({ verkoopprijs: v })} />
                </Veld>
                <Veld label="Resterende hypotheek">
                  <EuroInput value={input.bestaandeWoning.restHypotheek}
                    onChange={v => updateBestaandeWoning({ restHypotheek: v })} />
                </Veld>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer p-3 bg-blue-50 rounded-lg border border-blue-200">
                <input
                  type="checkbox"
                  checked={input.bestaandeWoning.meenemen}
                  onChange={e => updateBestaandeWoning({ meenemen: e.target.checked })}
                  className="rounded"
                />
                <span>
                  <strong>Hypotheek meenemen</strong>
                  <Tooltip tekst="U neemt de bestaande hypotheek met het huidige rentepercentage mee naar de nieuwe woning. Kan voordelig zijn als uw huidige rente lager is dan de marktrente." />
                  <br />
                  <span className="text-slate-500">Bestaande lening op huidig tarief overbrengen naar nieuwe woning</span>
                </span>
              </label>
              {input.bestaandeWoning.meenemen && (
                <div className="grid grid-cols-2 gap-4">
                  <Veld label="Huidig rentepercentage (%)" tooltip="Het rentepercentage op uw huidige hypotheek">
                    <input
                      type="number"
                      step="0.05"
                      value={input.bestaandeWoning.rentepercentage || ''}
                      onChange={e => updateBestaandeWoning({ rentepercentage: Number(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </Veld>
                  <Veld label="Resterende rentevaste periode (jaren)"
                    tooltip="Hoeveel jaar staat uw huidige rente nog vast?">
                    <input
                      type="number"
                      value={input.bestaandeWoning.resterendeRentevastePeriode || ''}
                      onChange={e => updateBestaandeWoning({ resterendeRentevastePeriode: Number(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </Veld>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-400 italic">Niet actief — vink aan als u een bestaande woning verkoopt</p>
          )}
        </section>
      </div>

      {/* ─── Resultaten ─── */}
      <div className="space-y-5 lg:sticky lg:top-4 lg:self-start">
        {resultaat.waarschuwingen.length > 0 && (
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 space-y-1">
            {resultaat.waarschuwingen.map((w, i) => (
              <p key={i} className="text-xs text-orange-700 flex gap-2">
                <span className="flex-shrink-0">⚠️</span>
                <span>{w}</span>
              </p>
            ))}
          </div>
        )}

        {/* Haalbaarheidscheck */}
        {input.koopsom > 0 && (
          <div className={`rounded-xl border p-5 ${resultaat.isHaalbaar ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
            <h3 className={`font-semibold text-sm uppercase tracking-wide mb-3 ${resultaat.isHaalbaar ? 'text-green-800' : 'text-red-800'}`}>
              Haalbaarheidscheck
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className={resultaat.isHaalbaar ? 'text-green-700' : 'text-red-700'}>Benodigde hypotheek</span>
                <span className="font-semibold">{formatEuro(resultaat.benodigdeHypotheek)}</span>
              </div>
              <div className="flex justify-between">
                <span className={resultaat.isHaalbaar ? 'text-green-700' : 'text-red-700'}>Maximale hypotheek</span>
                <span className="font-semibold">{formatEuro(resultaat.maxHypotheek)}</span>
              </div>
              {resultaat.effectiefEigenGeld > 0 && (
                <div className="flex justify-between text-xs text-slate-500 border-t border-current border-opacity-20 pt-1">
                  <span>Eigen geld ingezet (spaargeld + overwaarde)</span>
                  <span>{formatEuro(resultaat.effectiefEigenGeld)}</span>
                </div>
              )}
            </div>
            <div className={`mt-3 pt-3 border-t text-sm font-semibold flex items-center gap-2 ${resultaat.isHaalbaar ? 'border-green-200 text-green-800' : 'border-red-200 text-red-800'}`}>
              <span>{resultaat.isHaalbaar ? '✅' : '❌'}</span>
              <span>{resultaat.isHaalbaar ? 'Aankoop haalbaar' : `Financieringstekort: ${formatEuro(resultaat.benodigdeHypotheek - resultaat.maxHypotheek)}`}</span>
            </div>
          </div>
        )}

        {/* Maximale hypotheek */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-700 mb-4 text-sm uppercase tracking-wide">Maximale Hypotheek</h3>
          <div className="grid grid-cols-1 gap-3">
            <ResultaatKaart
              label="Maximale hypotheek"
              bedrag={resultaat.maxHypotheek}
              kleur="blauw"
              sublabel={`Laagste van inkomen (${formatEuro(resultaat.maxOpInkomen)}) en woning (${formatEuro(resultaat.maxOpWoningwaarde)})`}
            />
            <div className="grid grid-cols-2 gap-3">
              <ResultaatKaart label="Op basis van inkomen" bedrag={resultaat.maxOpInkomen} />
              <ResultaatKaart label="Op basis van woning (LTV)" bedrag={resultaat.maxOpWoningwaarde} />
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500 flex items-center gap-1">
                Toetsrente
                <Tooltip tekst="AFM-norm: minimaal 5% voor max-hypotheek berekening, ook als werkelijke rente lager is." />
              </span>
              <span className="font-medium">{formatPercent(resultaat.toetsrente)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Gecombineerd toetsinkomen</span>
              <span className="font-medium">{formatEuro(resultaat.toetsinkomen)}/jr</span>
            </div>
            {resultaat.energieLabelBonus > 0 && (
              <div className="flex justify-between text-green-700">
                <span>Energielabel-bonus</span>
                <span className="font-medium">+{formatEuro(resultaat.energieLabelBonus)}</span>
              </div>
            )}
          </div>
        </div>

        {/* NHG */}
        <div className={`rounded-xl border p-4 ${resultaat.nhgMogelijk ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-200'}`}>
          <div className="flex items-center gap-2">
            <span>{resultaat.nhgMogelijk ? '✅' : '❌'}</span>
            <span className="font-medium text-sm">
              NHG {resultaat.nhgMogelijk ? 'mogelijk' : 'niet mogelijk'}
            </span>
            <Tooltip tekst={`NHG-grens voor ${input.woningType === 'nieuwbouw' ? 'nieuwbouw' : 'bestaande woning'}: ${formatEuro(getNhgGrens(input.woningType))}. NHG geeft rentekorting en is een vangnet bij betalingsproblemen.`} />
          </div>
          {resultaat.nhgMogelijk && resultaat.nhgProvisie > 0 && (
            <p className="text-xs text-green-700 mt-1">NHG-provisie: {formatEuro(resultaat.nhgProvisie)} (eenmalig, 0,6%)</p>
          )}
        </div>

        {/* OVB */}
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <h3 className="font-semibold text-slate-700 text-sm mb-2">Overdrachtsbelasting</h3>
          <p className={`text-sm font-medium ${resultaat.ovbVrijstelling.vrijstellingBedrag > 0 ? 'text-green-700' : 'text-slate-700'}`}>
            {resultaat.ovbVrijstelling.toelichting}
          </p>
          {resultaat.ovbVrijstelling.vrijstellingBedrag > 0 && (
            <p className="text-xs text-green-600 mt-1">
              Besparing: {formatEuro(resultaat.ovbVrijstelling.vrijstellingBedrag)}
            </p>
          )}
        </div>

        {/* Bijkomende kosten */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-700 text-sm uppercase tracking-wide mb-3">Bijkomende Kosten (KK)</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Overdrachtsbelasting</span>
              <span>{formatEuro(resultaat.bijkomendeKosten.ovb)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Notariskosten</span>
              <span>{formatEuro(resultaat.bijkomendeKosten.notaris)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Taxatiekosten</span>
              <span>{formatEuro(resultaat.bijkomendeKosten.taxatie)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Hypotheekadvieskosten (indicatief)</span>
              <span>{formatEuro(resultaat.bijkomendeKosten.advies)}</span>
            </div>
            {resultaat.nhgMogelijk && (
              <div className="flex justify-between">
                <span className="text-slate-500">NHG-provisie (0,6%)</span>
                <span>{formatEuro(resultaat.bijkomendeKosten.nhgProvisie)}</span>
              </div>
            )}
            <div className="flex justify-between text-xs text-slate-400 border-t border-slate-100 pt-2">
              <span>Bankgarantie (tijdelijk, 10%)</span>
              <span>{formatEuro(resultaat.bijkomendeKosten.bankgarantie)}</span>
            </div>
            <div className="flex justify-between font-semibold pt-1 border-t border-slate-200">
              <span>Totaal bijkomende kosten</span>
              <span>{formatEuro(resultaat.bijkomendeKosten.totaal)}</span>
            </div>
          </div>
        </div>

        {/* Eigen geld check */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-700 text-sm uppercase tracking-wide mb-3">Eigen Geld Check</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Beschikbaar eigen geld</span>
              <span className="font-medium">{formatEuro(resultaat.effectiefEigenGeld)}</span>
            </div>
            {resultaat.overwaarde !== null && resultaat.overwaarde > 0 && (
              <div className="flex justify-between text-xs text-slate-400">
                <span className="pl-2">Waarvan overwaarde</span>
                <span>+{formatEuro(resultaat.overwaarde)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">Benodigd (bijkomende kosten)</span>
              <span className="font-medium">{formatEuro(resultaat.eigenInbreng)}</span>
            </div>
            <div className={`flex justify-between font-semibold pt-2 border-t border-slate-200 ${resultaat.spaargeldTekort ? 'text-red-700' : 'text-green-700'}`}>
              <span>Resterend na aankoop</span>
              <span className="flex items-center gap-1">
                {formatEuro(resultaat.resterendSpaargeld)}
                <span>{resultaat.spaargeldTekort ? '❌' : '✅'}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Doorstromer splitsing */}
        {resultaat.doorstromerSplitsing && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
            <h3 className="font-semibold text-blue-800 text-sm mb-3">Hypotheek Meenemen — Splitsing</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-blue-700">
                  Deel 1 — meegenomen {formatPercent(resultaat.doorstromerSplitsing.deel1Rente)}
                  <span className="text-xs text-blue-400 ml-1">(rente vast nog {resultaat.doorstromerSplitsing.deel1LooptijdMaanden / 12} jr)</span>
                </span>
                <span className="font-medium">{formatEuro(resultaat.doorstromerSplitsing.deel1Bedrag)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-blue-700">Deel 2 — nieuw {formatPercent(resultaat.doorstromerSplitsing.deel2Rente)}</span>
                <span className="font-medium">{formatEuro(resultaat.doorstromerSplitsing.deel2Bedrag)}</span>
              </div>
              <div className="flex justify-between font-semibold border-t border-blue-200 pt-2">
                <span className="text-blue-800">Gecombineerde maandlast</span>
                <span>{formatEuro(resultaat.doorstromerSplitsing.gecombineerdeMaandlast)}</span>
              </div>
              {resultaat.doorstromerSplitsing.meeneemVoordeel > 0 && (
                <p className="text-xs text-green-700 bg-green-50 rounded p-2 mt-2">
                  💰 Geschat voordeel van meenemen: {formatEuro(resultaat.doorstromerSplitsing.meeneemVoordeel)} over de resterende rentevaste periode
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
