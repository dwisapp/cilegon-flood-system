import { useState, useEffect, useRef } from 'react'
import { Share2, Send, CheckCircle, Loader2 } from 'lucide-react'
import { scenarios } from '../data/floodHistory'
import { submitKerugian, getKerugianStats } from '../lib/supabase'

const EWS_COST = 530_000_000

function formatRupiah(n) {
  if (n >= 1_000_000_000) return `Rp ${(n / 1_000_000_000).toFixed(2)} Miliar`
  if (n >= 1_000_000) return `Rp ${(n / 1_000_000).toFixed(1)} Juta`
  return `Rp ${n.toLocaleString('id-ID')}`
}

function AnimatedNumber({ value }) {
  const [displayed, setDisplayed] = useState(0)
  const prev = useRef(0)
  useEffect(() => {
    const start = prev.current
    const end = value
    const startTime = performance.now()
    const step = (now) => {
      const progress = Math.min((now - startTime) / 700, 1)
      const ease = 1 - Math.pow(1 - progress, 3)
      setDisplayed(Math.round(start + (end - start) * ease))
      if (progress < 1) requestAnimationFrame(step)
      else prev.current = end
    }
    requestAnimationFrame(step)
  }, [value])
  return <span>{formatRupiah(displayed)}</span>
}

const SLIDERS = [
  { key: 'rumahTerendam',   label: 'Rumah terendam',               unit: 'rumah', min: 0, max: 5000,  step: 1 },
  { key: 'tinggiGenangan',  label: 'Tinggi genangan rata-rata',     unit: 'cm',    min: 10, max: 200,  step: 1 },
  { key: 'lamaBanjir',      label: 'Lama banjir',                   unit: 'jam',   min: 1, max: 72,   step: 1 },
  { key: 'motorRusak',      label: 'Kendaraan roda 2 rusak',        unit: 'unit',  min: 0, max: 2000, step: 1 },
  { key: 'mobilRusak',      label: 'Kendaraan roda 4 rusak',        unit: 'unit',  min: 0, max: 500,  step: 1 },
  { key: 'umkmTerdampak',   label: 'UMKM terdampak',                unit: 'usaha', min: 0, max: 1000, step: 1 },
  { key: 'hariKerjaHilang', label: 'Hari kerja hilang per orang',   unit: 'hari',  min: 0, max: 14,   step: 1 },
  { key: 'wargaTerdampak',  label: 'Warga terdampak',               unit: 'jiwa',  min: 0, max: 50000, step: 10 },
]

const DEFAULTS = {
  rumahTerendam: 0, tinggiGenangan: 10, lamaBanjir: 1,
  motorRusak: 0, mobilRusak: 0, umkmTerdampak: 0,
  hariKerjaHilang: 0, wargaTerdampak: 0,
}

function calc(v) {
  const kerugianRumah = v.rumahTerendam * (v.tinggiGenangan / 100) * 5_000_000
  const kerugianMotor = v.motorRusak * 3_000_000
  const kerugianMobil = v.mobilRusak * 15_000_000
  const kerugianUMKM  = v.umkmTerdampak * v.hariKerjaHilang * 500_000
  const kerugianWarga = v.wargaTerdampak * v.hariKerjaHilang * 150_000
  const total = kerugianRumah + kerugianMotor + kerugianMobil + kerugianUMKM + kerugianWarga
  return { kerugianRumah, kerugianMotor, kerugianMobil, kerugianUMKM, kerugianWarga, total }
}

export default function Kalkulator() {
  const [values, setValues] = useState(DEFAULTS)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [stats, setStats] = useState(null) // { count, totalAggregate, totalWarga }
  const [mode, setMode] = useState('input') // 'input' | 'simulasi'

  const results = calc(values)

  // Load stats komunitas
  useEffect(() => {
    getKerugianStats().then(({ data }) => {
      if (!data?.length) return
      setStats({
        count: data.length,
        totalAggregate: data.reduce((s, r) => s + Number(r.total_kerugian), 0),
        totalWarga: data.reduce((s, r) => s + Number(r.warga_terdampak), 0),
      })
    })
  }, [submitted])

  const categories = [
    { label: 'Kerusakan Rumah',        value: results.kerugianRumah, color: '#ef4444' },
    { label: 'Motor Rusak',            value: results.kerugianMotor, color: '#f97316' },
    { label: 'Mobil Rusak',            value: results.kerugianMobil, color: '#f59e0b' },
    { label: 'Kerugian UMKM',          value: results.kerugianUMKM,  color: '#a78bfa' },
    { label: 'Kehilangan Pendapatan',  value: results.kerugianWarga, color: '#60a5fa' },
  ]
  const maxCat = Math.max(...categories.map((c) => c.value), 1)
  const ewsPayback = results.total > 0 ? (EWS_COST / results.total).toFixed(2) : '∞'

  const loadScenario = (key) => {
    const s = scenarios[key]
    setValues({ rumahTerendam: s.rumahTerendam, tinggiGenangan: s.tinggiGenangan,
      lamaBanjir: s.lamaBanjir, motorRusak: s.motorRusak, mobilRusak: s.mobilRusak,
      umkmTerdampak: s.umkmTerdampak, hariKerjaHilang: s.hariKerjaHilang,
      wargaTerdampak: s.wargaTerdampak })
    setMode('simulasi')
    setSubmitted(false)
  }

  const handleSubmit = async () => {
    if (results.total === 0) return
    setSubmitting(true)
    await submitKerugian(values, results.total)
    setSubmitting(false)
    setSubmitted(true)
  }

  const handleShare = () => {
    const text = `Kerugian banjir saya: ${formatRupiah(results.total)}\nBiaya EWS Cilegon: Rp 530 Juta\nEWS terbayar dalam ${ewsPayback} kejadian\ncilegon-banjir.id/kalkulator`
    if (navigator.share) navigator.share({ title: 'Kerugian Banjir Cilegon', text })
    else { navigator.clipboard.writeText(text); alert('Teks disalin!') }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="mb-5">
        <h1 className="font-display font-black text-3xl text-white tracking-wide">
          Kalkulator Kerugian
        </h1>
        <p className="text-gray-400 text-sm mt-1 font-mono">
          Hitung dan laporkan kerugian ekonomi akibat banjir
        </p>
      </div>

      {/* Stats komunitas */}
      {stats && (
        <div className="grid grid-cols-3 gap-3 mb-6">
          {[
            { label: 'Laporan masuk',       value: stats.count.toLocaleString('id-ID'),             color: 'text-accent' },
            { label: 'Total kerugian dilaporkan', value: formatRupiah(stats.totalAggregate),          color: 'text-red-400' },
            { label: 'Total warga terdampak', value: stats.totalWarga.toLocaleString('id-ID') + ' jiwa', color: 'text-amber-400' },
          ].map((s) => (
            <div key={s.label} className="bg-surface border border-border rounded-lg p-3 text-center">
              <p className={`font-display font-black text-lg ${s.color}`}>{s.value}</p>
              <p className="text-xs text-gray-500 font-mono mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Mode toggle */}
      <div className="flex gap-2 mb-5">
        <button
          onClick={() => { setMode('input'); setValues(DEFAULTS); setSubmitted(false) }}
          className={`px-4 py-2 rounded border text-xs font-mono transition-colors ${
            mode === 'input' ? 'border-accent text-accent bg-accent/10' : 'border-border text-gray-400'
          }`}
        >
          Laporkan Kerugian Saya
        </button>
        <button
          onClick={() => setMode('simulasi')}
          className={`px-4 py-2 rounded border text-xs font-mono transition-colors ${
            mode === 'simulasi' ? 'border-accent text-accent bg-accent/10' : 'border-border text-gray-400'
          }`}
        >
          Simulasi Skenario
        </button>
      </div>

      {/* Scenario buttons — hanya di mode simulasi */}
      {mode === 'simulasi' && (
        <div className="flex flex-wrap gap-2 mb-5">
          {Object.entries(scenarios).map(([key, s]) => (
            <button key={key} onClick={() => loadScenario(key)}
              className="px-4 py-2 rounded border border-border text-xs font-mono text-gray-300 hover:border-accent hover:text-accent transition-colors">
              {s.label}
            </button>
          ))}
          <button onClick={() => { setValues(DEFAULTS); setSubmitted(false) }}
            className="px-4 py-2 rounded border border-border text-xs font-mono text-gray-500 hover:text-gray-300 transition-colors">
            Reset
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sliders */}
        <div className="bg-surface border border-border rounded-lg p-4 space-y-4">
          <h2 className="font-display font-bold text-white text-lg">
            {mode === 'input' ? 'Kerugian Saya' : 'Parameter Simulasi'}
          </h2>
          {SLIDERS.map((s) => (
            <div key={s.key}>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs text-gray-400 font-mono">{s.label}</label>
                <span className="text-sm font-mono font-semibold text-white">
                  {values[s.key].toLocaleString('id-ID')} {s.unit}
                </span>
              </div>
              <input type="range" min={s.min} max={s.max} step={s.step} value={values[s.key]}
                onChange={(e) => { setValues({ ...values, [s.key]: Number(e.target.value) }); setSubmitted(false) }}
                className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-accent bg-border"
              />
              <div className="flex justify-between text-xs text-gray-600 font-mono mt-0.5">
                <span>{s.min.toLocaleString('id-ID')}</span>
                <span>{s.max.toLocaleString('id-ID')}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Results */}
        <div className="space-y-4">
          {/* Total */}
          <div className="bg-surface border border-red-600/40 rounded-lg p-5 text-center">
            <p className="text-xs text-gray-500 font-mono mb-1">ESTIMASI KERUGIAN</p>
            <p className="font-display font-black text-3xl md:text-4xl text-red-400 tracking-wide">
              <AnimatedNumber value={results.total} />
            </p>
          </div>

          {/* Breakdown */}
          <div className="bg-surface border border-border rounded-lg p-4">
            <h3 className="text-sm font-mono text-gray-400 mb-3">Rincian</h3>
            <div className="space-y-2.5">
              {categories.map((c) => (
                <div key={c.label}>
                  <div className="flex justify-between text-xs font-mono mb-1">
                    <span className="text-gray-300">{c.label}</span>
                    <span style={{ color: c.color }}>{formatRupiah(c.value)}</span>
                  </div>
                  <div className="h-2 bg-bg rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${(c.value / maxCat) * 100}%`, backgroundColor: c.color }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Submit button — hanya di mode input */}
          {mode === 'input' && (
            submitted ? (
              <div className="flex items-center justify-center gap-2 px-4 py-3 rounded bg-green-900/40 border border-green-700 text-green-400 font-mono text-sm">
                <CheckCircle className="w-4 h-4" />
                Kerugian kamu sudah tercatat. Terima kasih!
              </div>
            ) : (
              <button
                disabled={submitting || results.total === 0}
                onClick={handleSubmit}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded bg-red-600 text-white font-mono font-semibold text-sm hover:bg-red-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {submitting
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> Mengirim...</>
                  : <><Send className="w-4 h-4" /> Laporkan Kerugian Ini</>
                }
              </button>
            )
          )}

          <button onClick={handleShare}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded border border-accent text-accent font-mono font-semibold text-sm hover:bg-accent hover:text-bg transition-colors">
            <Share2 className="w-4 h-4" />
            Bagikan ke Media Sosial
          </button>
        </div>
      </div>
    </div>
  )
}
