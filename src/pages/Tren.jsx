import { useState, useEffect } from 'react'
import { format, parseISO, startOfMonth } from 'date-fns'
import { id } from 'date-fns/locale'
import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts'
import { TrendingUp, Calendar, Users, Database, AlertCircle } from 'lucide-react'
import { floodHistory, majorEvents } from '../data/floodHistory'
import { getLaporanPerBulan } from '../lib/supabase'

// Agregasi laporan Supabase per bulan
function agregasiPerBulan(laporan) {
  const map = {}
  laporan.forEach((l) => {
    const key = format(startOfMonth(parseISO(l.created_at)), 'yyyy-MM')
    if (!map[key]) map[key] = { bulan: key, laporan: 0, bahaya: 0 }
    map[key].laporan++
    if (l.kondisi === 'parah' || l.kondisi === 'darurat') map[key].bahaya++
  })
  return Object.values(map).sort((a, b) => a.bulan.localeCompare(b.bulan))
}

// Agregasi laporan Supabase per tahun (untuk gabung dengan historis)
function agregasiPerTahun(laporan) {
  const map = {}
  laporan.forEach((l) => {
    const year = new Date(l.created_at).getFullYear()
    if (!map[year]) map[year] = { year, events: 0, affected: 0 }
    map[year].events++
  })
  return map
}

const BAR_COLORS_HIST = floodHistory.map((d) =>
  d.year >= 2024 ? '#ef4444' : '#00d4ff'
)

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-surface border border-border rounded p-3 text-xs font-mono shadow-lg">
      <p className="text-gray-400 mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }} className="font-bold">
          {p.name}: {Number(p.value).toLocaleString('id-ID')}
        </p>
      ))}
    </div>
  )
}

export default function Tren() {
  const [laporanBulan, setLaporanBulan] = useState([])
  const [laporanTahun, setLaporanTahun] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getLaporanPerBulan().then(({ data }) => {
      if (data?.length) {
        setLaporanBulan(agregasiPerBulan(data))
        setLaporanTahun(agregasiPerTahun(data))
      }
      setLoading(false)
    })
  }, [])

  // Gabungkan data historis dengan data live Supabase
  const combinedHistory = floodHistory.map((h) => ({
    ...h,
    events: laporanTahun[h.year]?.events ?? h.events,
    sumber: laporanTahun[h.year] ? 'live' : 'estimasi',
  }))

  // Tambah tahun 2026 jika ada laporan
  if (laporanTahun[2026]) {
    combinedHistory.push({
      year: 2026,
      events: laporanTahun[2026].events,
      affected: 0,
      sumber: 'live',
    })
  }

  const pctIncrease = Math.round(
    ((floodHistory[floodHistory.length - 1].events - floodHistory[0].events) /
      floodHistory[0].events) * 100
  )

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="mb-4">
        <h1 className="font-display font-black text-3xl text-white tracking-wide">
          Tren Historis Banjir
        </h1>
        <p className="text-gray-400 text-sm mt-1 font-mono">
          Kota Cilegon · Data historis + laporan warga real-time
        </p>
      </div>

      {/* Sumber data badge */}
      <div className="flex flex-wrap gap-2 mb-6 text-xs font-mono">
        <span className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-accent/40 text-accent bg-accent/5">
          <span className="w-2 h-2 rounded-full bg-accent" /> Live — laporan warga (Supabase)
        </span>
        <span className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-border text-gray-400">
          <span className="w-2 h-2 rounded-full bg-gray-500" /> Estimasi historis — berita lokal & BPBD
        </span>
        <span className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-purple-600/40 text-purple-400 bg-purple-950/20">
          <Database className="w-3 h-3" /> Groundsource dataset (segera)
        </span>
      </div>

      {/* Key callout */}
      <div className="bg-red-950/50 border border-red-600/40 rounded-lg p-4 mb-6 flex items-start gap-3">
        <TrendingUp className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-red-400 font-display font-bold text-xl">
            Frekuensi banjir naik {pctIncrease}% dalam 5 tahun terakhir
          </p>
          <p className="text-gray-400 text-xs font-mono mt-1">
            Dari 4 kejadian (2020) menjadi 11 kejadian (2025) — estimasi berdasarkan pemberitaan lokal
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Chart historis per tahun */}
        <div className="bg-surface border border-border rounded-lg p-4">
          <h2 className="font-display font-bold text-white text-lg mb-1 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-accent" />
            Kejadian Banjir per Tahun
          </h2>
          <p className="text-xs text-gray-600 font-mono mb-4">
            Biru = estimasi · Merah = tinggi · Cyan outline = data laporan warga
          </p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={combinedHistory} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2d3d" />
              <XAxis dataKey="year" tick={{ fill: '#9ca3af', fontSize: 11, fontFamily: 'monospace' }} />
              <YAxis tick={{ fill: '#9ca3af', fontSize: 11, fontFamily: 'monospace' }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="events" name="Kejadian" radius={[3, 3, 0, 0]}>
                {combinedHistory.map((d, i) => (
                  <Cell
                    key={i}
                    fill={d.sumber === 'live' ? '#00d4ff' : BAR_COLORS_HIST[i] || '#00d4ff'}
                    stroke={d.sumber === 'live' ? '#00d4ff' : 'transparent'}
                    strokeWidth={d.sumber === 'live' ? 2 : 0}
                    fillOpacity={d.sumber === 'live' ? 1 : 0.7}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Chart laporan warga per bulan (live) */}
        <div className="bg-surface border border-border rounded-lg p-4">
          <h2 className="font-display font-bold text-white text-lg mb-1 flex items-center gap-2">
            <Users className="w-4 h-4 text-accent" />
            Laporan Warga per Bulan
          </h2>
          <p className="text-xs text-gray-600 font-mono mb-4">
            Data real dari laporan warga · diperbarui otomatis
          </p>
          {loading ? (
            <div className="h-[220px] flex items-center justify-center text-gray-600 font-mono text-xs animate-pulse">
              Memuat...
            </div>
          ) : laporanBulan.length === 0 ? (
            <div className="h-[220px] flex flex-col items-center justify-center gap-2 text-gray-600 font-mono text-xs">
              <AlertCircle className="w-5 h-5" />
              Belum ada data laporan
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={laporanBulan} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e2d3d" />
                <XAxis
                  dataKey="bulan"
                  tickFormatter={(v) => format(parseISO(v + '-01'), 'MMM yy', { locale: id })}
                  tick={{ fill: '#9ca3af', fontSize: 11, fontFamily: 'monospace' }}
                />
                <YAxis tick={{ fill: '#9ca3af', fontSize: 11, fontFamily: 'monospace' }} />
                <Tooltip
                  labelFormatter={(v) => format(parseISO(v + '-01'), 'MMMM yyyy', { locale: id })}
                  content={<CustomTooltip />}
                />
                <Bar dataKey="laporan" name="Laporan" fill="#00d4ff" radius={[3, 3, 0, 0]} />
                <Bar dataKey="bahaya" name="Parah/Darurat" fill="#ef4444" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Warga terdampak historis */}
      <div className="bg-surface border border-border rounded-lg p-4 mb-8">
        <h2 className="font-display font-bold text-white text-lg mb-1 flex items-center gap-2">
          <Users className="w-4 h-4 text-accent" />
          Estimasi Warga Terdampak per Tahun
        </h2>
        <p className="text-xs text-gray-600 font-mono mb-4">
          Estimasi dari pemberitaan lokal · akan diperbarui dengan Groundsource dataset
        </p>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={floodHistory} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e2d3d" />
            <XAxis dataKey="year" tick={{ fill: '#9ca3af', fontSize: 11, fontFamily: 'monospace' }} />
            <YAxis tick={{ fill: '#9ca3af', fontSize: 11, fontFamily: 'monospace' }} />
            <Tooltip content={<CustomTooltip />} />
            <Line
              type="monotone" dataKey="affected" name="Terdampak"
              stroke="#00d4ff" strokeWidth={2.5}
              dot={{ fill: '#00d4ff', strokeWidth: 0, r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Timeline kejadian besar */}
      <section className="mb-8">
        <h2 className="font-display font-bold text-white text-xl tracking-wide mb-4">
          Kejadian Banjir Besar
        </h2>
        <div className="relative">
          <div className="absolute left-3 top-0 bottom-0 w-px bg-border" />
          <div className="space-y-4 pl-10">
            {majorEvents.map((e, i) => (
              <div key={i} className="relative">
                <div className="absolute -left-[30px] w-3 h-3 rounded-full bg-accent border-2 border-bg top-1" />
                <div className="bg-surface border border-border rounded-lg p-4 hover:border-accent/40 transition-colors">
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
                    <h3 className="font-display font-bold text-white text-base">{e.title}</h3>
                    <span className="text-xs font-mono text-gray-500">
                      {format(new Date(e.date), 'd MMMM yyyy', { locale: id })}
                    </span>
                  </div>
                  <p className="text-sm text-gray-300 mb-2">{e.description}</p>
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className="text-xs font-mono text-red-400 font-bold">
                      {e.affected.toLocaleString('id-ID')} jiwa terdampak
                    </span>
                    <span className="text-xs text-gray-500">·</span>
                    {e.kecamatan.map((k) => (
                      <span key={k} className="text-xs font-mono px-2 py-0.5 rounded bg-bg border border-border text-gray-400">
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Data source footer */}
      <div className="border border-border rounded-lg p-4 text-xs font-mono text-gray-500 space-y-1.5">
        <p className="text-gray-400 font-semibold mb-2 flex items-center gap-1.5">
          <Database className="w-3.5 h-3.5" /> Sumber Data
        </p>
        <p>• <span className="text-accent">Laporan warga</span> — dikumpulkan melalui cilegon-banjir.id (real-time)</p>
        <p>• <span className="text-gray-300">Data historis</span> — estimasi dari pemberitaan lokal & laporan BPBD Cilegon</p>
        <p>• <span className="text-purple-400">Groundsource dataset</span> — Mayo et al. (2026), Zenodo. Dataset banjir global dari 2,6 juta artikel berita. <span className="text-gray-600">(segera diintegrasikan)</span></p>
        <p className="text-gray-600 mt-2">Bukan afiliasi pemerintah. Data terbuka untuk publik.</p>
      </div>
    </div>
  )
}
