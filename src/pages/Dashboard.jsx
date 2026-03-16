import { useState, useEffect } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { id } from 'date-fns/locale'
import { MessageSquare, Clock, MapPin, Loader2 } from 'lucide-react'
import HeroStatus from '../components/HeroStatus'
import KecamatanCard from '../components/KecamatanCard'
import StatusBadge from '../components/StatusBadge'
import ReportForm from '../components/ReportForm'
import { getLaporanHariIni, subscribeLaporan } from '../lib/supabase'
import { kecamatan as wilayahData } from '../data/wilayah'

const kondisiRank = { darurat: 4, parah: 3, sedang: 2, ringan: 1 }

function deriveStatus(kondisi) {
  if (!kondisi) return 'AMAN'
  if (kondisi === 'darurat' || kondisi === 'parah') return 'BAHAYA'
  if (kondisi === 'sedang') return 'SIAGA'
  return 'AMAN'
}

function buildKecamatanList(laporan) {
  return wilayahData.map((kec) => {
    const laporanKec = laporan.filter((l) => l.kecamatan_id === kec.id)

    if (!laporanKec.length) {
      return { id: kec.id, name: kec.name, status: 'AMAN', kondisi_terparah: null, reports_today: 0, last_report: null }
    }

    const worst = laporanKec.reduce((a, b) =>
      (kondisiRank[b.kondisi] || 0) > (kondisiRank[a.kondisi] || 0) ? b : a
    )
    const latest = laporanKec.reduce((a, b) =>
      new Date(b.created_at) > new Date(a.created_at) ? b : a
    )

    return {
      id: kec.id,
      name: kec.name,
      status: deriveStatus(worst.kondisi),
      kondisi_terparah: worst.kondisi,
      reports_today: laporanKec.length,
      last_report: latest.created_at,
    }
  })
}

function deriveCityStatus(kecamatanList) {
  if (kecamatanList.some((k) => k.status === 'BAHAYA')) return 'BAHAYA'
  if (kecamatanList.some((k) => k.status === 'SIAGA')) return 'SIAGA'
  return 'AMAN'
}

export default function Dashboard() {
  const [laporan, setLaporan] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [updatedAt, setUpdatedAt] = useState(null)

  useEffect(() => {
    getLaporanHariIni().then(({ data, error: err }) => {
      if (err) { setError('Gagal memuat data. Periksa konfigurasi Supabase.'); setLoading(false); return }
      setLaporan(data || [])
      setUpdatedAt(new Date().toISOString())
      setLoading(false)
    })

    const channel = subscribeLaporan((newReport) => {
      setLaporan((prev) => [newReport, ...prev])
      setUpdatedAt(new Date().toISOString())
    })
    return () => channel.unsubscribe?.()
  }, [])

  const kecamatanList = buildKecamatanList(laporan)
  const cityStatus = deriveCityStatus(kecamatanList)
  const totalReports = laporan.length
  const bahayaCount = kecamatanList.filter((k) => k.status === 'BAHAYA').length
  const terparahAll = laporan.reduce((a, b) =>
    (kondisiRank[b.kondisi] || 0) > (kondisiRank[a?.kondisi] || 0) ? b : a
  , null)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-accent font-mono text-sm gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Memuat data...
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <p className="text-red-400 font-mono text-sm">{error}</p>
        <p className="text-gray-600 font-mono text-xs mt-2">
          Pastikan <code className="text-gray-400">.env</code> sudah diisi dengan VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY
        </p>
      </div>
    )
  }

  return (
    <div>
      <HeroStatus status={cityStatus} updatedAt={updatedAt || new Date().toISOString()} />

      {/* Stats bar */}
      <div className="bg-surface border-b border-border">
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap gap-6 text-xs font-mono text-gray-400">
          <span>
            Laporan hari ini: <span className="text-accent font-bold">{totalReports}</span>
          </span>
          <span>
            Kecamatan bahaya: <span className="text-red-400 font-bold">{bahayaCount}</span>
          </span>
          {terparahAll && (
            <span>
              Kondisi terparah: <span className="text-amber-400 font-bold">{terparahAll.kondisi}</span>
            </span>
          )}
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Kecamatan grid */}
        <section className="mb-8">
          <h2 className="font-display font-bold text-white text-xl tracking-wide mb-4">
            Status per Kecamatan
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {kecamatanList.map((k) => (
              <KecamatanCard key={k.id} data={k} />
            ))}
          </div>
        </section>

        {/* Key message */}
        <section className="mb-8">
          <div className="bg-surface border border-amber-600/40 rounded-lg p-4 font-mono">
            <p className="font-semibold text-amber-400 mb-1">💡 Fakta yang perlu diketahui:</p>
            <ul className="space-y-1 text-amber-200/80 text-xs">
              <li>• Sistem peringatan dini bisa dibangun dengan <strong className="text-amber-300">Rp 530 Juta</strong> — kurang dari 0,025% APBD Cilegon</li>
              <li>• Banjir Januari 2026: <strong className="text-amber-300">3.509 jiwa terdampak</strong>, ribuan rumah terendam</li>
              <li>• Cilegon <strong className="text-amber-300">belum memiliki sistem peringatan dini banjir resmi</strong></li>
            </ul>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Report form */}
          <section id="laporkan">
            <h2 className="font-display font-bold text-white text-xl tracking-wide mb-4">
              Laporkan Banjir
            </h2>
            <ReportForm
              onSuccess={() =>
                getLaporanHariIni().then(({ data }) => {
                  if (data) { setLaporan(data); setUpdatedAt(new Date().toISOString()) }
                })
              }
            />
          </section>

          {/* Feed laporan */}
          <section>
            <h2 className="font-display font-bold text-white text-xl tracking-wide mb-4 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-accent" />
              Laporan Terbaru
            </h2>
            <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
              {laporan.length === 0 && (
                <p className="text-sm text-gray-600 font-mono text-center py-8">
                  Belum ada laporan hari ini
                </p>
              )}
              {laporan.map((r) => {
                const kecStatus = kecamatanList.find((k) => k.id === r.kecamatan_id)?.status || 'AMAN'
                return (
                  <div
                    key={r.id}
                    className="bg-surface border border-border rounded-lg p-3 hover:border-accent/30 transition-colors"
                  >
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <MapPin className="w-3.5 h-3.5 text-accent flex-shrink-0" />
                      <span className="text-xs font-mono font-semibold text-white">
                        {r.kecamatan_name}
                      </span>
                      <StatusBadge status={kecStatus} size="sm" />
                      {r.kondisi_label && (
                        <span className="text-xs font-mono text-gray-400">· {r.kondisi_label}</span>
                      )}
                      <span className="ml-auto flex items-center gap-1 text-xs text-gray-500 font-mono">
                        <Clock className="w-3 h-3" />
                        {formatDistanceToNow(new Date(r.created_at), { addSuffix: true, locale: id })}
                      </span>
                    </div>
                    {r.foto_url && (
                      <img
                        src={r.foto_url}
                        alt="laporan"
                        className="mt-2 w-full max-h-40 object-cover rounded-lg border border-border"
                      />
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        </div>
      </div>

      <div className="fixed bottom-3 right-3 text-xs text-gray-700 font-mono pointer-events-none select-none">
        cilegon-banjir.id
      </div>
    </div>
  )
}
