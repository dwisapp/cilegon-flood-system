import { useState, useEffect, useRef } from 'react'
import { Camera, MapPin, CheckCircle, ChevronRight, ChevronLeft, Loader2, X } from 'lucide-react'
import { namaKecamatan, getKecamatan } from '../data/wilayah'
import { submitLaporan } from '../lib/supabase'

const kondisiOptions = [
  { value: 'ringan',  label: 'Genangan kecil',        emoji: '🟡', desc: 'Di bawah mata kaki' },
  { value: 'sedang',  label: 'Setinggi betis',         emoji: '🟠', desc: 'Sekitar 30–50 cm' },
  { value: 'parah',   label: 'Setinggi pinggang',      emoji: '🔴', desc: 'Sekitar 50–100 cm' },
  { value: 'darurat', label: 'Sangat dalam / darurat', emoji: '⚫', desc: 'Lebih dari 100 cm' },
]

const STEP_LABELS = ['Lokasi', 'Kondisi', 'Kirim']

export default function ReportForm({ onSuccess }) {
  const [step, setStep] = useState(1)
  const [selectedKecamatan, setSelectedKecamatan] = useState('')
  const [selectedKondisi, setSelectedKondisi] = useState('')
  const [foto, setFoto] = useState(null)
  const [fotoPreview, setFotoPreview] = useState(null)
  const [coords, setCoords] = useState({ lat: null, lng: null })
  const [gpsStatus, setGpsStatus] = useState('idle') // idle | loading | ok | denied
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const fileInputRef = useRef(null)

  // Minta GPS saat form dibuka
  useEffect(() => {
    if (!navigator.geolocation) return
    setGpsStatus('loading')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setGpsStatus('ok')
      },
      () => setGpsStatus('denied'),
      { timeout: 6000 }
    )
  }, [])

  const handleFoto = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setFoto(file)
    setFotoPreview(URL.createObjectURL(file))
  }

  const removeFoto = () => {
    setFoto(null)
    setFotoPreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const getFinalCoords = () => {
    if (coords.lat && coords.lng) return coords
    const kec = getKecamatan(selectedKecamatan)
    return { lat: kec?.lat || null, lng: kec?.lng || null }
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    setError(null)
    const finalCoords = getFinalCoords()
    const kec = getKecamatan(selectedKecamatan)
    const kondisi = kondisiOptions.find((k) => k.value === selectedKondisi)

    const { error: err } = await submitLaporan({
      kecamatan_id: selectedKecamatan,
      kecamatan_name: kec?.name,
      kondisi: selectedKondisi,
      kondisi_label: kondisi?.label,
      foto,
      lat: finalCoords.lat,
      lng: finalCoords.lng,
    })

    setSubmitting(false)
    if (err) {
      setError('Gagal mengirim laporan. Coba lagi.')
      return
    }
    setStep(4) // success state
    onSuccess?.()
  }

  // ── Success screen ──
  if (step === 4) {
    return (
      <div className="bg-surface border border-border rounded-lg p-6 text-center">
        <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
        <h3 className="font-display font-bold text-white text-lg mb-1">Laporan Terkirim!</h3>
        <p className="text-sm text-gray-400 font-mono mb-4">
          Laporan kamu sudah masuk dan akan muncul di peta
        </p>
        <button
          onClick={() => { setStep(1); setSelectedKecamatan(''); setSelectedKondisi(''); setFoto(null); setFotoPreview(null) }}
          className="px-5 py-2 rounded bg-accent text-bg font-mono font-semibold text-sm hover:bg-accent-dim transition-colors"
        >
          Kirim Laporan Lagi
        </button>
      </div>
    )
  }

  return (
    <div className="bg-surface border border-border rounded-lg overflow-hidden">
      {/* Step indicator */}
      <div className="flex border-b border-border">
        {STEP_LABELS.map((label, i) => {
          const num = i + 1
          const active = step === num
          const done = step > num
          return (
            <div
              key={num}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-mono transition-colors ${
                active ? 'bg-accent/10 text-accent border-b-2 border-accent' :
                done ? 'text-green-400' : 'text-gray-600'
              }`}
            >
              <span className={`w-4 h-4 rounded-full flex items-center justify-center text-xs ${
                done ? 'bg-green-500 text-white' :
                active ? 'bg-accent text-bg' : 'bg-border text-gray-500'
              }`}>
                {done ? '✓' : num}
              </span>
              {label}
            </div>
          )
        })}
      </div>

      <div className="p-4">

        {/* ── Step 1: Pilih Kecamatan ── */}
        {step === 1 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-3">
              <MapPin className="w-4 h-4 text-accent" />
              <h3 className="font-display font-bold text-white text-base">Pilih Lokasi</h3>
            </div>

            {/* GPS status */}
            <div className={`flex items-center gap-2 text-xs font-mono px-3 py-2 rounded border ${
              gpsStatus === 'ok' ? 'border-green-700 bg-green-950/40 text-green-400' :
              gpsStatus === 'denied' ? 'border-amber-700 bg-amber-950/40 text-amber-400' :
              gpsStatus === 'loading' ? 'border-border text-gray-400' : 'border-border text-gray-600'
            }`}>
              {gpsStatus === 'ok' && <><span className="w-2 h-2 rounded-full bg-green-400 inline-block" /> GPS aktif — koordinat tersimpan</>}
              {gpsStatus === 'denied' && <><span className="w-2 h-2 rounded-full bg-amber-400 inline-block" /> GPS diblokir — koordinat kecamatan dipakai</>}
              {gpsStatus === 'loading' && <><Loader2 className="w-3 h-3 animate-spin" /> Mendeteksi lokasi...</>}
              {gpsStatus === 'idle' && <>Lokasi GPS tidak tersedia</>}
            </div>

            <div>
              <label className="block text-xs text-gray-400 font-mono mb-1">Kecamatan</label>
              <select
                value={selectedKecamatan}
                onChange={(e) => setSelectedKecamatan(e.target.value)}
                className="w-full bg-bg border border-border rounded px-3 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-accent"
              >
                <option value="">Pilih kecamatan...</option>
                {namaKecamatan.map((k) => (
                  <option key={k.id} value={k.id}>{k.name}</option>
                ))}
              </select>
            </div>

            {selectedKecamatan && (
              <div className="text-xs text-gray-500 font-mono">
                Kelurahan: {getKecamatan(selectedKecamatan)?.kelurahan.join(', ')}
              </div>
            )}

            <button
              disabled={!selectedKecamatan}
              onClick={() => setStep(2)}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-accent text-bg font-mono font-semibold text-sm hover:bg-accent-dim transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Lanjut <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ── Step 2: Pilih Kondisi + Foto ── */}
        {step === 2 && (
          <div className="space-y-3">
            <h3 className="font-display font-bold text-white text-base mb-3">Kondisi Banjir</h3>

            <div className="grid grid-cols-2 gap-2">
              {kondisiOptions.map((k) => (
                <button
                  key={k.value}
                  onClick={() => setSelectedKondisi(k.value)}
                  className={`flex flex-col items-start p-3 rounded-lg border text-left transition-colors ${
                    selectedKondisi === k.value
                      ? 'border-accent bg-accent/10'
                      : 'border-border hover:border-gray-500'
                  }`}
                >
                  <span className="text-xl mb-1">{k.emoji}</span>
                  <span className="text-xs font-mono font-semibold text-white leading-tight">{k.label}</span>
                  <span className="text-xs text-gray-500 font-mono mt-0.5">{k.desc}</span>
                </button>
              ))}
            </div>

            {/* Foto upload */}
            <div>
              <label className="block text-xs text-gray-400 font-mono mb-1">
                Foto (opsional)
              </label>
              {fotoPreview ? (
                <div className="relative">
                  <img
                    src={fotoPreview}
                    alt="preview"
                    className="w-full h-36 object-cover rounded-lg border border-border"
                  />
                  <button
                    onClick={removeFoto}
                    className="absolute top-2 right-2 bg-bg/80 rounded-full p-1 text-gray-300 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex items-center justify-center gap-2 h-20 rounded-lg border border-dashed border-border text-gray-500 hover:border-gray-500 hover:text-gray-300 transition-colors text-sm font-mono"
                >
                  <Camera className="w-4 h-4" />
                  Ambil / Unggah Foto
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFoto}
                className="hidden"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setStep(1)}
                className="flex items-center gap-1 px-4 py-2.5 rounded border border-border text-gray-400 font-mono text-sm hover:border-gray-500 hover:text-white transition-colors"
              >
                <ChevronLeft className="w-4 h-4" /> Kembali
              </button>
              <button
                disabled={!selectedKondisi}
                onClick={() => setStep(3)}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-accent text-bg font-mono font-semibold text-sm hover:bg-accent-dim transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Lanjut <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ── Step 3: Konfirmasi & Kirim ── */}
        {step === 3 && (
          <div className="space-y-3">
            <h3 className="font-display font-bold text-white text-base mb-3">Konfirmasi Laporan</h3>

            <div className="bg-bg rounded-lg p-3 space-y-2 text-sm font-mono border border-border">
              <div className="flex justify-between">
                <span className="text-gray-500">Kecamatan</span>
                <span className="text-white">{getKecamatan(selectedKecamatan)?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Kondisi</span>
                <span className="text-white">
                  {kondisiOptions.find((k) => k.value === selectedKondisi)?.emoji}{' '}
                  {kondisiOptions.find((k) => k.value === selectedKondisi)?.label}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Foto</span>
                <span className={foto ? 'text-green-400' : 'text-gray-600'}>
                  {foto ? foto.name.substring(0, 20) + '…' : 'Tidak ada'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Koordinat</span>
                <span className={coords.lat ? 'text-green-400' : 'text-amber-400'}>
                  {coords.lat ? 'GPS aktif' : 'Koordinat kecamatan'}
                </span>
              </div>
            </div>

            {fotoPreview && (
              <img
                src={fotoPreview}
                alt="preview"
                className="w-full h-32 object-cover rounded-lg border border-border"
              />
            )}

            {error && (
              <p className="text-xs text-red-400 font-mono text-center">{error}</p>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => setStep(2)}
                className="flex items-center gap-1 px-4 py-2.5 rounded border border-border text-gray-400 font-mono text-sm hover:border-gray-500 hover:text-white transition-colors"
              >
                <ChevronLeft className="w-4 h-4" /> Kembali
              </button>
              <button
                disabled={submitting}
                onClick={handleSubmit}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-red-600 text-white font-mono font-semibold text-sm hover:bg-red-700 transition-colors disabled:opacity-60"
              >
                {submitting ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Mengirim...</>
                ) : (
                  <>Kirim Laporan</>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
