import { formatDistanceToNow } from 'date-fns'
import { id } from 'date-fns/locale'
import StatusBadge from './StatusBadge'

const KONDISI_CONFIG = {
  darurat: { label: 'Sangat dalam / darurat', pct: 100, color: 'bg-purple-500' },
  parah:   { label: 'Setinggi pinggang',       pct: 75,  color: 'bg-red-500' },
  sedang:  { label: 'Setinggi betis',           pct: 50,  color: 'bg-amber-400' },
  ringan:  { label: 'Genangan kecil',           pct: 25,  color: 'bg-yellow-400' },
}

export default function KecamatanCard({ data }) {
  const { name, status, kondisi_terparah, last_report, reports_today } = data

  const kondisi = KONDISI_CONFIG[kondisi_terparah]

  const lastReportText = last_report
    ? formatDistanceToNow(new Date(last_report), { addSuffix: true, locale: id })
    : null

  return (
    <div className="bg-surface border border-border rounded-lg p-4 hover:border-accent/40 transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-display font-bold text-white text-lg tracking-wide">{name}</h3>
          <p className="text-xs text-gray-500 font-mono mt-0.5">Kecamatan</p>
        </div>
        <StatusBadge status={status} size="md" />
      </div>

      {/* Kondisi bar */}
      <div className="mb-3">
        <div className="flex justify-between items-center mb-1">
          <span className="text-xs text-gray-400 font-mono">Kondisi Terparah</span>
          <span className="text-xs font-mono font-semibold text-white">
            {kondisi ? kondisi_terparah : '—'}
          </span>
        </div>
        <div className="h-2 bg-bg rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${kondisi?.color ?? 'bg-gray-700'}`}
            style={{ width: `${kondisi?.pct ?? 0}%` }}
          />
        </div>
        <p className="text-xs text-gray-600 font-mono mt-1 truncate">
          {kondisi?.label ?? 'Tidak ada laporan'}
        </p>
      </div>

      {/* Stats */}
      <div className="flex items-center justify-between text-xs text-gray-500 font-mono border-t border-border pt-2 mt-2">
        <span>
          Laporan: <span className="text-accent font-semibold">{reports_today}</span>
        </span>
        {lastReportText && (
          <span className="text-gray-600">{lastReportText}</span>
        )}
      </div>
    </div>
  )
}
