import { useState } from 'react'
import MaxHypotheek from '@/components/MaxHypotheek'
import MaandlastenSimulator from '@/components/MaandlastenSimulator'
import RisicoAnalyse from '@/components/RisicoAnalyse'
import ScenarioVergelijker from '@/components/ScenarioVergelijker'
import RentesPanel from '@/components/RentesPanel'
import { useRentes } from '@/hooks/useRentes'
import type { MaxHypotheekInput } from '@/types'

type TabId = 'max' | 'maandlasten' | 'risico' | 'vergelijker'

const TABS: { id: TabId; label: string }[] = [
  { id: 'max', label: 'Max Hypotheek' },
  { id: 'maandlasten', label: 'Maandlasten' },
  { id: 'risico', label: 'Risico Analyse' },
  { id: 'vergelijker', label: "Scenario's" },
]

const DEFAULT_INPUT: MaxHypotheekInput = {
  partner1: {
    actief: true,
    inkomenType: 'vast',
    jaarinkomen: 0,
    zzp: { jaar1: 0, jaar2: 0, jaar3: 0, aantalJarenActief: 3, conservatief: false },
    leeftijd: 30,
  },
  partner2: {
    actief: false,
    inkomenType: 'vast',
    jaarinkomen: 0,
    zzp: { jaar1: 0, jaar2: 0, jaar3: 0, aantalJarenActief: 3, conservatief: false },
    leeftijd: 30,
  },
  studieschuld: 0,
  studieschuldType: 'geen',
  overigeSchulden: 0,
  spaargeld: 0,
  koopsom: 0,
  woningType: 'bestaand',
  energieLabel: 'onbekend',
  bestaandeWoning: {
    actief: false,
    verkoopprijs: 0,
    restHypotheek: 0,
    rentepercentage: 2.0,
    resterendeRentevastePeriode: 5,
    meenemen: false,
  },
  werkelijkeRente: 3.90,
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('max')
  const [input, setInput] = useState<MaxHypotheekInput>(DEFAULT_INPUT)
  const [rentesOpen, setRentesOpen] = useState(false)
  const { tabel } = useRentes()

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 text-white rounded-lg p-2">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">Hypotheek Adviseur</h1>
              <p className="text-xs text-slate-500">Persoonlijke rekentool — op basis van Nederlandse normen 2026</p>
            </div>
          </div>
        </div>
        <div className="max-w-5xl mx-auto px-4">
          <nav className="flex items-center gap-1 overflow-x-auto">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
            <div className="ml-auto flex-shrink-0 py-2">
              <button
                onClick={() => setRentesOpen(o => !o)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-full transition-colors whitespace-nowrap"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                Actuele rentes
              </button>
            </div>
          </nav>
        </div>
      </header>

      <RentesPanel tabel={tabel} open={rentesOpen} onClose={() => setRentesOpen(false)} />

      {/* Rente status banner */}
      <div className="bg-amber-50 border-b border-amber-200">
        <div className="max-w-5xl mx-auto px-4 py-2 flex items-center gap-2 text-xs text-amber-700">
          <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>
            Indicatieve rentes bijgewerkt op {tabel.bijgewerktOp}. Verificeer altijd actuele tarieven bij uw bank.
          </span>
        </div>
      </div>

      {/* Hoofdinhoud */}
      <main className="max-w-5xl mx-auto px-4 py-6">
        {activeTab === 'max' && <MaxHypotheek input={input} onChange={setInput} />}
        {activeTab === 'maandlasten' && <MaandlastenSimulator maxInput={input} />}
        {activeTab === 'risico' && <RisicoAnalyse maxInput={input} />}
        {activeTab === 'vergelijker' && <ScenarioVergelijker maxInput={input} />}
      </main>

      {/* Disclaimer */}
      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <p className="text-xs text-slate-400 text-center">
            ⚠️ Indicatief rekentool voor persoonlijk gebruik. Gebaseerd op NIBUD 2026, NHG 2026 en AFM normen.
            Raadpleeg altijd een gecertificeerd hypotheekadviseur (AFM-vergunning) voor officieel advies.
          </p>
        </div>
      </footer>
    </div>
  )
}
