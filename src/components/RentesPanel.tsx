import type { RenteTabel } from '@/types'

const PERIODES = [
  { key: '1', label: '1 jaar' },
  { key: '5', label: '5 jaar' },
  { key: '10', label: '10 jaar' },
  { key: '15', label: '15 jaar' },
  { key: '20', label: '20 jaar' },
  { key: '30', label: '30 jaar' },
]

function laagste(obj: Record<string, number>): number {
  return Math.min(...Object.values(obj))
}

export default function RentesPanel({
  tabel,
  open,
  onClose,
}: {
  tabel: RenteTabel
  open: boolean
  onClose: () => void
}) {
  if (!open) return null

  const laagsteNhg = laagste(tabel.nhg)
  const laagsteGeen = laagste(tabel.geen_nhg)

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/30 z-40"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed top-16 right-4 z-50 bg-white rounded-xl shadow-2xl border border-slate-200 w-80">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
          <div>
            <h2 className="font-semibold text-slate-800 text-sm">Actuele hypotheekrentes</h2>
            <p className="text-xs text-slate-400 mt-0.5">indicatief · grote NL banken</p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabel */}
        <div className="p-3">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500">
                <th className="text-left font-medium pb-2">Periode</th>
                <th className="text-right font-medium pb-2">
                  <span className="bg-green-100 text-green-700 px-1.5 py-0.5 rounded text-xs">Met NHG</span>
                </th>
                <th className="text-right font-medium pb-2">
                  <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-xs">Zonder NHG</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PERIODES.map(({ key, label }) => {
                const nhgRente = tabel.nhg[key]
                const geenRente = tabel.geen_nhg[key]
                const isLaagsteNhg = nhgRente === laagsteNhg
                const isLaagsteGeen = geenRente === laagsteGeen
                return (
                  <tr key={key} className="hover:bg-slate-50">
                    <td className="py-1.5 text-slate-700">{label}</td>
                    <td className="py-1.5 text-right">
                      <span className={isLaagsteNhg
                        ? 'font-bold text-green-700 bg-green-50 px-1.5 py-0.5 rounded'
                        : 'text-slate-700'
                      }>
                        {nhgRente.toFixed(2).replace('.', ',')}%
                      </span>
                    </td>
                    <td className="py-1.5 text-right">
                      <span className={isLaagsteGeen
                        ? 'font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded'
                        : 'text-slate-700'
                      }>
                        {geenRente.toFixed(2).replace('.', ',')}%
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-slate-50 rounded-b-xl border-t border-slate-100">
          <p className="text-xs text-slate-400">
            Bijgewerkt op {tabel.bijgewerktOp} · Controleer altijd de actuele tarieven bij uw bank.
          </p>
        </div>
      </div>
    </>
  )
}
