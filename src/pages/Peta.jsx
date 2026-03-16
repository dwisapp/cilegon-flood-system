import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, CircleMarker, Popup, LayerGroup, useMap } from 'react-leaflet'
import L from 'leaflet'
import { formatDistanceToNow } from 'date-fns'
import { id } from 'date-fns/locale'
import { Search, Layers, Info, Wifi, X, Clock, ImageIcon } from 'lucide-react'
import { kecamatan as wilayahData } from '../data/wilayah'
import { infrastructureProblems } from '../data/kecamatanData'
import { getLaporanHariIni, subscribeLaporan } from '../lib/supabase'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

const CILEGON_CENTER = [-6.0020, 106.0451]

const kondisiColor = {
  ringan:  '#EF9F27',
  sedang:  '#D85A30',
  parah:   '#E24B4A',
  darurat: '#7F77DD',
}

const kondisiLabel = {
  ringan:  'Genangan kecil (< mata kaki)',
  sedang:  'Setinggi betis (~30–50 cm)',
  parah:   'Setinggi pinggang (~50–100 cm)',
  darurat: 'Sangat dalam / darurat (>100 cm)',
}

const kondisiRank = { darurat: 4, parah: 3, sedang: 2, ringan: 1 }

// Hitung status & warna circle dari laporan nyata
function getKecamatanFromLaporan(kec, laporanList) {
  const laporan = laporanList.filter((l) => l.kecamatan_id === kec.id)
  if (!laporan.length) return { ...kec, status: null, color: null, laporan }

  const worst = laporan.reduce((a, b) =>
    (kondisiRank[b.kondisi] || 0) > (kondisiRank[a.kondisi] || 0) ? b : a
  )

  const color = kondisiColor[worst.kondisi] || '#888'
  const status = worst.kondisi === 'darurat' || worst.kondisi === 'parah'
    ? 'BAHAYA'
    : worst.kondisi === 'sedang'
    ? 'SIAGA'
    : 'RINGAN'

  return { ...kec, status, color, laporan, worstKondisi: worst.kondisi }
}

const INFRA_EMOJI = { pagar_ks: '🏭', drainase_mampet: '🚧', bangunan_liar: '🏠' }

function FlyTo({ target }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], 14, { duration: 0.8 })
  }, [target, map])
  return null
}

export default function Peta() {
  const [laporan, setLaporan] = useState([])
  const [loading, setLoading] = useState(true)
  const [showInfra, setShowInfra] = useState(false)
  const [search, setSearch] = useState('')
  const [flyTarget, setFlyTarget] = useState(null)
  const [selectedKec, setSelectedKec] = useState(null) // panel kanan

  useEffect(() => {
    getLaporanHariIni().then(({ data }) => {
      if (data) setLaporan(data)
      setLoading(false)
    })

    const channel = subscribeLaporan((newReport) => {
      setLaporan((prev) => [newReport, ...prev])
    })
    return () => channel.unsubscribe?.()
  }, [])

  // Semua kecamatan dengan laporan teragregasi
  const kecamatanWithData = wilayahData.map((kec) =>
    getKecamatanFromLaporan(kec, laporan)
  )

  const filtered = kecamatanWithData.filter((k) =>
    k.name.toLowerCase().includes(search.toLowerCase())
  )

  // Kecamatan yang punya laporan (untuk side panel list)
  const activeKecamatan = kecamatanWithData.filter((k) => k.laporan.length > 0)

  const handleKecClick = (kec) => {
    setSelectedKec(kec)
    setFlyTarget(kec)
  }

  return (
    <div className="flex flex-col" style={{ height: 'calc(100vh - 56px)' }}>
      {/* Top controls */}
      <div className="bg-surface border-b border-border px-4 py-2 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-44 max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
          <input
            type="text"
            placeholder="Cari kecamatan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-bg border border-border rounded px-3 py-1.5 pl-8 text-xs text-white font-mono focus:outline-none focus:border-accent"
          />
        </div>

        <button
          onClick={() => setShowInfra(!showInfra)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-mono transition-colors ${
            showInfra ? 'border-accent text-accent bg-accent/10' : 'border-border text-gray-400'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          Infrastruktur
        </button>

        <div className="flex items-center gap-1.5 text-xs font-mono text-green-400">
          <Wifi className="w-3.5 h-3.5" />
          Live · {laporan.length} laporan hari ini
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden relative">
        {loading && (
          <div className="absolute inset-0 bg-bg/90 z-[1001] flex items-center justify-center">
            <p className="text-accent font-mono text-sm animate-pulse">Memuat laporan...</p>
          </div>
        )}

        {/* MAP */}
        <div className="flex-1">
          <MapContainer
            center={CILEGON_CENTER}
            zoom={12}
            style={{ height: '100%', width: '100%' }}
            zoomControl={false}
          >
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; OSM &copy; CARTO'
            />

            {/* Circle per kecamatan — warna & ukuran dari laporan nyata */}
            {filtered.map((kec) => {
              if (!kec.laporan.length) return null
              const radius = Math.min(12 + kec.laporan.length * 4, 38)
              return (
                <CircleMarker
                  key={kec.id}
                  center={[kec.lat, kec.lng]}
                  radius={radius}
                  pathOptions={{
                    color: kec.color,
                    fillColor: kec.color,
                    fillOpacity: 0.35,
                    weight: 2,
                  }}
                  eventHandlers={{ click: () => handleKecClick(kec) }}
                >
                  <Popup>
                    <div className="font-mono min-w-[190px]">
                      <p className="font-bold text-white text-sm mb-2">{kec.name}</p>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="text-gray-400">Jumlah laporan:</span>
                          <span className="text-white font-bold">{kec.laporan.length}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Kondisi terparah:</span>
                          <span style={{ color: kec.color, fontWeight: 700 }}>
                            {kondisiLabel[kec.worstKondisi]?.split('(')[0].trim()}
                          </span>
                        </div>
                      </div>
                      <button
                        className="mt-3 w-full text-xs font-mono text-center py-1.5 rounded border border-current"
                        style={{ color: kec.color, borderColor: kec.color }}
                        onClick={() => handleKecClick(kec)}
                      >
                        Lihat semua laporan →
                      </button>
                    </div>
                  </Popup>
                </CircleMarker>
              )
            })}

            {/* Pin individual laporan yang punya koordinat GPS */}
            {laporan
              .filter((l) => l.lat && l.lng)
              .map((l) => (
                <CircleMarker
                  key={l.id}
                  center={[l.lat, l.lng]}
                  radius={6}
                  pathOptions={{
                    color: kondisiColor[l.kondisi] || '#888',
                    fillColor: kondisiColor[l.kondisi] || '#888',
                    fillOpacity: 1,
                    weight: 1.5,
                  }}
                >
                  <Popup>
                    <div className="font-mono min-w-[180px]">
                      <p className="font-bold text-white mb-1">{l.kecamatan_name}</p>
                      <p className="text-xs mb-1" style={{ color: kondisiColor[l.kondisi] }}>
                        {kondisiLabel[l.kondisi]}
                      </p>
                      {l.foto_url && (
                        <img
                          src={l.foto_url}
                          alt="foto"
                          className="w-full rounded mt-1"
                          style={{ maxHeight: 110, objectFit: 'cover' }}
                        />
                      )}
                      <p className="text-xs text-gray-500 mt-1.5">
                        {formatDistanceToNow(new Date(l.created_at), { addSuffix: true, locale: id })}
                      </p>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}

            {/* Infrastruktur layer */}
            {showInfra && (
              <LayerGroup>
                {infrastructureProblems.map((p) => (
                  <CircleMarker
                    key={p.id}
                    center={[p.lat, p.lng]}
                    radius={9}
                    pathOptions={{ color: '#f59e0b', fillColor: '#f59e0b', fillOpacity: 0.7, weight: 1.5 }}
                  >
                    <Popup>
                      <div className="font-mono min-w-[200px]">
                        <p className="font-bold text-amber-400 mb-1">{INFRA_EMOJI[p.type]} {p.label}</p>
                        <p className="text-xs text-gray-300">{p.description}</p>
                      </div>
                    </Popup>
                  </CircleMarker>
                ))}
              </LayerGroup>
            )}

            {flyTarget && <FlyTo target={flyTarget} />}
          </MapContainer>
        </div>

        {/* Legenda */}
        <div
          style={{ position: 'absolute', bottom: 16, left: 12, zIndex: 1000 }}
          className="bg-surface/95 border border-border rounded-lg p-3 text-xs font-mono"
        >
          <p className="text-gray-400 font-semibold mb-2 flex items-center gap-1">
            <Info className="w-3.5 h-3.5" /> Kondisi Laporan
          </p>
          {Object.entries(kondisiColor).map(([k, c]) => (
            <div key={k} className="flex items-center gap-2 mb-1">
              <span className="w-3 h-3 rounded-full" style={{ background: c }} />
              <span className="text-gray-300 capitalize">{k}</span>
            </div>
          ))}
          <p className="text-gray-600 mt-2">Ukuran circle = jumlah laporan</p>
        </div>

        {/* Panel kanan — daftar kecamatan atau detail laporan */}
        <div className="hidden lg:flex flex-col w-72 bg-surface border-l border-border overflow-hidden">
          {selectedKec ? (
            // Detail laporan kecamatan terpilih
            <>
              <div className="p-3 border-b border-border flex items-center justify-between">
                <div>
                  <h3 className="font-display font-bold text-white">{selectedKec.name}</h3>
                  <p className="text-xs font-mono mt-0.5" style={{ color: selectedKec.color }}>
                    {selectedKec.laporan.length} laporan · kondisi terparah:{' '}
                    {selectedKec.worstKondisi}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedKec(null)}
                  className="text-gray-500 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {selectedKec.laporan.map((l) => (
                  <div
                    key={l.id}
                    className="border-b border-border/50 p-3 hover:bg-bg transition-colors"
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <span
                        className="text-xs font-mono font-bold px-2 py-0.5 rounded"
                        style={{
                          color: kondisiColor[l.kondisi],
                          background: kondisiColor[l.kondisi] + '22',
                          border: `1px solid ${kondisiColor[l.kondisi]}55`,
                        }}
                      >
                        {l.kondisi_label || kondisiLabel[l.kondisi]?.split('(')[0].trim()}
                      </span>
                      <span className="ml-auto flex items-center gap-1 text-xs text-gray-500 font-mono">
                        <Clock className="w-3 h-3" />
                        {formatDistanceToNow(new Date(l.created_at), { addSuffix: true, locale: id })}
                      </span>
                    </div>
                    {l.foto_url ? (
                      <img
                        src={l.foto_url}
                        alt="foto laporan"
                        className="w-full rounded-lg border border-border"
                        style={{ maxHeight: 130, objectFit: 'cover' }}
                      />
                    ) : (
                      <div className="flex items-center gap-1.5 text-xs text-gray-600 font-mono">
                        <ImageIcon className="w-3.5 h-3.5" />
                        Tidak ada foto
                      </div>
                    )}
                    {l.lat && l.lng && (
                      <p className="text-xs text-gray-600 font-mono mt-1">
                        📍 {l.lat.toFixed(4)}, {l.lng.toFixed(4)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </>
          ) : (
            // Daftar kecamatan dengan laporan
            <>
              <div className="p-3 border-b border-border">
                <h3 className="font-display font-bold text-white">Laporan per Kecamatan</h3>
                <p className="text-xs text-gray-500 font-mono mt-0.5">Klik untuk lihat detail</p>
              </div>
              <div className="flex-1 overflow-y-auto">
                {activeKecamatan.length === 0 && !loading && (
                  <p className="text-gray-600 font-mono text-xs text-center py-8">
                    Belum ada laporan hari ini
                  </p>
                )}
                {activeKecamatan
                  .sort((a, b) => b.laporan.length - a.laporan.length)
                  .map((k) => (
                    <button
                      key={k.id}
                      onClick={() => handleKecClick(k)}
                      className="w-full text-left px-3 py-3 border-b border-border/50 hover:bg-bg transition-colors"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono font-semibold text-sm text-white">{k.name}</span>
                        <span
                          className="text-xs font-mono font-bold px-2 py-0.5 rounded"
                          style={{
                            color: k.color,
                            background: k.color + '22',
                            border: `1px solid ${k.color}55`,
                          }}
                        >
                          {k.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-gray-500 font-mono">
                        <span>{k.laporan.length} laporan</span>
                        <span>·</span>
                        <span>Terparah: {k.worstKondisi}</span>
                      </div>
                    </button>
                  ))}
                {/* Kecamatan tanpa laporan */}
                {kecamatanWithData
                  .filter((k) => k.laporan.length === 0)
                  .map((k) => (
                    <div
                      key={k.id}
                      className="px-3 py-2.5 border-b border-border/30"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm text-gray-600">{k.name}</span>
                        <span className="text-xs font-mono text-gray-700">AMAN</span>
                      </div>
                    </div>
                  ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Mobile: bottom sheet saat kecamatan dipilih */}
      {selectedKec && (
        <div className="lg:hidden absolute bottom-0 left-0 right-0 z-[1002] bg-surface border-t border-border rounded-t-2xl max-h-72 overflow-y-auto">
          <div className="flex items-center justify-between p-3 border-b border-border sticky top-0 bg-surface">
            <div>
              <p className="font-display font-bold text-white">{selectedKec.name}</p>
              <p className="text-xs font-mono" style={{ color: selectedKec.color }}>
                {selectedKec.laporan.length} laporan
              </p>
            </div>
            <button onClick={() => setSelectedKec(null)} className="text-gray-500 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
          {selectedKec.laporan.map((l) => (
            <div key={l.id} className="flex items-start gap-3 p-3 border-b border-border/50">
              <span
                className="text-xs font-mono font-bold px-2 py-0.5 rounded flex-shrink-0 mt-0.5"
                style={{
                  color: kondisiColor[l.kondisi],
                  background: kondisiColor[l.kondisi] + '22',
                  border: `1px solid ${kondisiColor[l.kondisi]}55`,
                }}
              >
                {l.kondisi}
              </span>
              <div className="flex-1 min-w-0">
                {l.foto_url && (
                  <img
                    src={l.foto_url}
                    alt="foto"
                    className="w-full rounded mb-1.5"
                    style={{ maxHeight: 90, objectFit: 'cover' }}
                  />
                )}
                <p className="text-xs text-gray-500 font-mono">
                  {formatDistanceToNow(new Date(l.created_at), { addSuffix: true, locale: id })}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
