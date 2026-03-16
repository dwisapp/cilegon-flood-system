# PROMPT 1 — Setup Wilayah Cilegon (Hardcode)

Tambahkan file `src/data/wilayah.js` dengan data lengkap wilayah Kota Cilegon.
Tidak perlu fetch API apapun — hardcode saja.

Data yang dibutuhkan:
- 8 kecamatan dengan ID, nama, koordinat center, dan daftar kelurahan
- Dipakai untuk: form laporan (pilih kecamatan), peta, dan filter

```js
// src/data/wilayah.js
export const kecamatan = [
  {
    id: "ciwandan",
    code: "367201",
    name: "Ciwandan",
    lat: -6.0400,
    lng: 105.9800,
    kelurahan: ["Tegal Ratu","Kebon Tatar","Randakari","Banjar Negara","Gunungsugih","Kepuh"]
  },
  {
    id: "citangkil",
    code: "367202",
    name: "Citangkil",
    lat: -6.0150,
    lng: 106.0100,
    kelurahan: ["Citangkil","Kebonsari","Warnasari","Samangraya","Tamanbaru","Lebakdenok","Dringo"]
  },
  {
    id: "pulomerak",
    code: "367203",
    name: "Pulomerak",
    lat: -5.9200,
    lng: 105.9500,
    kelurahan: ["Suralaya","Mekarsari","Lebak Gede","Waringin Kurung","Tamansari"]
  },
  {
    id: "purwakarta",
    code: "367204",
    name: "Purwakarta",
    lat: -6.0300,
    lng: 106.0900,
    kelurahan: ["Purwakarta","Kotabumi","Pabean","Kepuh Sari","Kedaleman"]
  },
  {
    id: "grogol",
    code: "367205",
    name: "Grogol",
    lat: -5.9800,
    lng: 106.0300,
    kelurahan: ["Grogol","Kubangsari","Rawa Arum","Gerem","Tuwel"]
  },
  {
    id: "jombang",
    code: "367206",
    name: "Jombang",
    lat: -6.0000,
    lng: 106.0800,
    kelurahan: ["Jombang Wetan","Masigit","Gedong Dalem","Sukmajaya","Panggung Rawi"]
  },
  {
    id: "cibeber",
    code: "367207",
    name: "Cibeber",
    lat: -6.0100,
    lng: 106.0600,
    kelurahan: ["Cibeber","Kalitimbang","Cikerai","Bulakan","Karang Asem","Jayamukti"]
  },
  {
    id: "gerogol",
    code: "367208",
    name: "Gerogol",
    lat: -5.9900,
    lng: 106.0200,
    kelurahan: ["Gerogol","Kotabumi Baru","Sumur Pecung","Simpang","Cilegon"]
  }
]

// Helper: cari kecamatan by id
export const getKecamatan = (id) => kecamatan.find(k => k.id === id)

// Helper: semua nama kecamatan untuk dropdown/pilihan
export const namaKecamatan = kecamatan.map(k => ({ id: k.id, name: k.name }))
```

Setelah file dibuat, import dan gunakan `namaKecamatan` di komponen `ReportForm.jsx`
untuk mengisi pilihan kecamatan di langkah 1 form laporan.

---

# PROMPT 2 — Supabase: Laporan Warga

Setup koneksi Supabase dan semua fungsi untuk laporan banjir dari warga.
Tabel `laporan_banjir` dan Storage foto **sudah ada** di Supabase.

## 2A. Pastikan struktur tabel sudah sesuai

Jalankan SQL ini di Supabase SQL Editor untuk memastikan kolom lengkap:

```sql
alter table laporan_banjir
  add column if not exists kecamatan_id text,
  add column if not exists kecamatan_name text,
  add column if not exists kondisi text,
  add column if not exists kondisi_label text,
  add column if not exists foto_url text,
  add column if not exists lat double precision,
  add column if not exists lng double precision,
  add column if not exists created_at timestamptz default now();

-- RLS: semua bisa baca dan insert
alter table laporan_banjir enable row level security;
create policy "public read" on laporan_banjir for select using (true);
create policy "public insert" on laporan_banjir for insert with check (true);
```

## 2B. Buat file `src/lib/supabase.js`

```js
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)

// ─── LAPORAN ──────────────────────────────────────────

// Submit laporan banjir dari warga
export const submitLaporan = async ({ kecamatan_id, kecamatan_name, kondisi, kondisi_label, foto, lat, lng }) => {
  let foto_url = null

  // Upload foto ke Storage jika ada
  if (foto) {
    const ext = foto.name.split('.').pop()
    const fileName = `laporan/${Date.now()}.${ext}`
    const { error: uploadError } = await supabase.storage
      .from('flood-photos')                  // ← ganti dengan nama bucket kamu
      .upload(fileName, foto, { contentType: foto.type, upsert: false })

    if (!uploadError) {
      const { data } = supabase.storage
        .from('flood-photos')
        .getPublicUrl(fileName)
      foto_url = data.publicUrl
    }
  }

  return await supabase.from('laporan_banjir').insert({
    kecamatan_id,
    kecamatan_name,
    kondisi,
    kondisi_label,
    foto_url,
    lat,
    lng,
    created_at: new Date().toISOString()
  })
}

// Ambil 20 laporan terbaru (untuk feed di dashboard)
export const getLaporanTerbaru = async () => {
  const { data, error } = await supabase
    .from('laporan_banjir')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(20)
  return { data, error }
}

// Ambil semua laporan hari ini (untuk peta)
export const getLaporanHariIni = async () => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const { data, error } = await supabase
    .from('laporan_banjir')
    .select('*')
    .gte('created_at', today.toISOString())
    .order('created_at', { ascending: false })
  return { data, error }
}

// Realtime: subscribe laporan baru
export const subscribeLaporan = (onNewReport) => {
  const channel = supabase
    .channel('laporan-realtime')
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'laporan_banjir'
    }, (payload) => onNewReport(payload.new))
    .subscribe()
  return channel // simpan untuk unsubscribe nanti
}

// ─── KECAMATAN STATUS ─────────────────────────────────

// Ambil status semua kecamatan
export const getKecamatanStatus = async () => {
  const { data, error } = await supabase
    .from('kecamatan_status')
    .select('*')
    .order('id')
  return { data, error }
}

// Realtime: update otomatis jika admin ubah status
export const subscribeKecamatanStatus = (onUpdate) => {
  const channel = supabase
    .channel('status-realtime')
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'kecamatan_status'
    }, (payload) => onUpdate(payload.new))
    .subscribe()
  return channel
}

// Helper: hitung status dari tinggi air
export const getStatus = (water_level_cm) => {
  if (water_level_cm < 30) return 'AMAN'
  if (water_level_cm <= 70) return 'SIAGA'
  return 'BAHAYA'
}

// Helper: city status = status terburuk
export const getCityStatus = (list) => {
  if (list.some(k => getStatus(k.water_level_cm) === 'BAHAYA')) return 'BAHAYA'
  if (list.some(k => getStatus(k.water_level_cm) === 'SIAGA')) return 'SIAGA'
  return 'AMAN'
}

// ─── DESAK COUNTER ────────────────────────────────────

export const getDesakCount = async () => {
  const { count } = await supabase
    .from('desak_counter')
    .select('*', { count: 'exact', head: true })
  return count || 0
}

export const submitDesak = async (nama = 'Anonim') => {
  return await supabase
    .from('desak_counter')
    .insert({ nama, created_at: new Date().toISOString() })
}
```

## 2C. Update `ReportForm.jsx`

Form laporan 3 langkah. Setelah user submit, panggil `submitLaporan()` dari supabase.js.

Mapping kondisi ke label yang mudah dibaca:
```js
const kondisiOptions = [
  { value: 'ringan',  label: 'Genangan kecil',      emoji: '🟡', desc: 'Di bawah mata kaki' },
  { value: 'sedang',  label: 'Setinggi betis',       emoji: '🟠', desc: 'Sekitar 30–50 cm' },
  { value: 'parah',   label: 'Setinggi pinggang',    emoji: '🔴', desc: 'Sekitar 50–100 cm' },
  { value: 'darurat', label: 'Sangat dalam/darurat', emoji: '⚫', desc: 'Lebih dari 100 cm' },
]
```

Setelah user pilih kecamatan di langkah 1, otomatis isi `lat` dan `lng` dari `wilayah.js`
berdasarkan kecamatan yang dipilih:
```js
import { getKecamatan } from '../data/wilayah'
const kec = getKecamatan(selectedKecamatanId)
// kec.lat dan kec.lng dipakai saat submit
```

---

# PROMPT 3 — Peta dengan Laporan Warga

Buat halaman `src/pages/Peta.jsx` dengan peta interaktif Leaflet yang menampilkan:
1. Marker per kecamatan dengan warna status banjir
2. Pin laporan warga hari ini langsung di atas peta
3. Popup informatif untuk setiap marker

## Dependencies yang dibutuhkan:
```
npm install leaflet react-leaflet
```

## Implementasi `Peta.jsx`:

```jsx
import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, CircleMarker, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { kecamatan } from '../data/wilayah'
import { getLaporanHariIni, getKecamatanStatus, getStatus, subscribeLaporan } from '../lib/supabase'

// Fix icon Leaflet di Vite
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

// Warna berdasarkan status
const statusColor = {
  AMAN:    '#1D9E75',
  SIAGA:   '#BA7517',
  BAHAYA:  '#E24B4A',
}

// Warna berdasarkan kondisi laporan
const kondisiColor = {
  ringan:  '#EF9F27',
  sedang:  '#D85A30',
  parah:   '#E24B4A',
  darurat: '#7F77DD',
}

export default function Peta() {
  const [laporan, setLaporan] = useState([])
  const [statusData, setStatusData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const [laporanRes, statusRes] = await Promise.all([
        getLaporanHariIni(),
        getKecamatanStatus()
      ])
      if (laporanRes.data) setLaporan(laporanRes.data)
      if (statusRes.data) setStatusData(statusRes.data)
      setLoading(false)
    }
    load()

    // Realtime: laporan baru langsung muncul di peta
    const channel = subscribeLaporan((newReport) => {
      setLaporan(prev => [newReport, ...prev])
    })

    return () => channel.unsubscribe?.()
  }, [])

  // Gabungkan data kecamatan dengan status dari Supabase
  const kecamatanWithStatus = kecamatan.map(kec => {
    const status = statusData.find(s => s.id === kec.id)
    return {
      ...kec,
      water_level_cm: status?.water_level_cm || 0,
      status: status ? getStatus(status.water_level_cm) : 'AMAN'
    }
  })

  return (
    <div style={{ height: 'calc(100vh - 60px)', width: '100%' }}>
      {loading && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: '#0a0f14', color: '#94a3b8', zIndex: 1000
        }}>
          Memuat peta...
        </div>
      )}

      <MapContainer
        center={[-6.0020, 106.0451]}
        zoom={12}
        style={{ height: '100%', width: '100%' }}
        zoomControl={false}
      >
        {/* Dark tile layer */}
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://carto.com/">CARTO</a>'
        />

        {/* Circle marker per kecamatan — warna = status banjir */}
        {kecamatanWithStatus.map(kec => (
          <CircleMarker
            key={kec.id}
            center={[kec.lat, kec.lng]}
            radius={28}
            pathOptions={{
              color: statusColor[kec.status],
              fillColor: statusColor[kec.status],
              fillOpacity: 0.25,
              weight: 2
            }}
          >
            <Popup>
              <div style={{ minWidth: 160 }}>
                <strong>{kec.name}</strong><br />
                <span style={{ color: statusColor[kec.status], fontWeight: 600 }}>
                  {kec.status}
                </span><br />
                <span style={{ fontSize: 12 }}>
                  Tinggi air: {kec.water_level_cm} cm
                </span><br />
                <span style={{ fontSize: 12, color: '#666' }}>
                  {laporan.filter(l => l.kecamatan_id === kec.id).length} laporan hari ini
                </span>
              </div>
            </Popup>
          </CircleMarker>
        ))}

        {/* Pin laporan warga — hanya yang punya koordinat */}
        {laporan
          .filter(l => l.lat && l.lng)
          .map(l => (
            <CircleMarker
              key={l.id}
              center={[l.lat, l.lng]}
              radius={8}
              pathOptions={{
                color: kondisiColor[l.kondisi] || '#888',
                fillColor: kondisiColor[l.kondisi] || '#888',
                fillOpacity: 0.9,
                weight: 2
              }}
            >
              <Popup>
                <div style={{ minWidth: 160 }}>
                  <strong>{l.kecamatan_name}</strong><br />
                  <span style={{ fontSize: 13 }}>{l.kondisi_label}</span><br />
                  {l.foto_url && (
                    <img
                      src={l.foto_url}
                      alt="foto laporan"
                      style={{ width: '100%', borderRadius: 6, marginTop: 6 }}
                    />
                  )}
                  <span style={{ fontSize: 11, color: '#888', display: 'block', marginTop: 4 }}>
                    {new Date(l.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB
                  </span>
                </div>
              </Popup>
            </CircleMarker>
          ))
        }
      </MapContainer>

      {/* Legend */}
      <div style={{
        position: 'absolute',
        bottom: 80,
        left: 12,
        background: 'rgba(10,15,20,0.9)',
        border: '0.5px solid rgba(255,255,255,0.1)',
        borderRadius: 8,
        padding: '10px 14px',
        zIndex: 1000,
        fontSize: 12,
        color: '#94a3b8'
      }}>
        <div style={{ fontWeight: 600, color: '#f1f5f9', marginBottom: 6 }}>Status Kecamatan</div>
        {Object.entries(statusColor).map(([status, color]) => (
          <div key={status} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <div style={{ width: 12, height: 12, borderRadius: '50%', background: color }} />
            <span>{status}</span>
          </div>
        ))}
        <div style={{ fontWeight: 600, color: '#f1f5f9', margin: '8px 0 6px' }}>Laporan Warga</div>
        {Object.entries(kondisiColor).map(([kondisi, color]) => (
          <div key={kondisi} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
            <span style={{ textTransform: 'capitalize' }}>{kondisi}</span>
          </div>
        ))}
      </div>

      {/* Counter laporan hari ini */}
      <div style={{
        position: 'absolute',
        top: 12,
        right: 12,
        background: 'rgba(10,15,20,0.9)',
        border: '0.5px solid rgba(255,255,255,0.1)',
        borderRadius: 8,
        padding: '8px 14px',
        zIndex: 1000,
        fontSize: 12,
        color: '#94a3b8'
      }}>
        <span style={{ color: '#38bdf8', fontWeight: 600, fontSize: 18 }}>
          {laporan.length}
        </span>
        <span style={{ marginLeft: 6 }}>laporan hari ini</span>
      </div>
    </div>
  )
}
```

## Catatan penting untuk peta:

1. **Laporan tanpa koordinat** — jika user tidak mengizinkan GPS, laporan tetap tersimpan
   tapi tidak muncul sebagai pin (hanya masuk ke feed). Ini normal.

2. **Realtime** — laporan baru langsung muncul sebagai pin tanpa perlu refresh.

3. **CSS Leaflet** — wajib import di `main.jsx` atau `App.jsx`:
   ```js
   import 'leaflet/dist/leaflet.css'
   ```

4. **Tile CartoDB Dark** — sesuai design sistem dark theme. Gratis, tanpa API key.

---

# PROMPT 4 — Integrasi GPS ke Form Laporan

Saat warga submit laporan, minta izin GPS untuk ambil koordinat.
Koordinat ini yang akan jadi pin di peta.

Tambahkan di `ReportForm.jsx` sebelum submit:

```js
// Ambil koordinat GPS saat form dibuka (langkah 1)
const [coords, setCoords] = useState({ lat: null, lng: null })

useEffect(() => {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {
        // User tolak GPS — fallback ke koordinat center kecamatan
        // akan diisi setelah user pilih kecamatan di langkah 1
      },
      { timeout: 5000 }
    )
  }
}, [])

// Jika GPS tidak tersedia, pakai koordinat kecamatan dari wilayah.js
const getFallbackCoords = (kecamatanId) => {
  const kec = getKecamatan(kecamatanId)
  return { lat: kec?.lat || null, lng: kec?.lng || null }
}

// Saat submit
const handleSubmit = async () => {
  const finalCoords = (coords.lat && coords.lng)
    ? coords
    : getFallbackCoords(selectedKecamatan)

  await submitLaporan({
    kecamatan_id: selectedKecamatan,
    kecamatan_name: getKecamatan(selectedKecamatan)?.name,
    kondisi: selectedKondisi,
    kondisi_label: kondisiOptions.find(k => k.value === selectedKondisi)?.label,
    foto: selectedFoto,
    lat: finalCoords.lat,
    lng: finalCoords.lng
  })
}
```

---

# Urutan build yang disarankan:

1. Jalankan **PROMPT 1** → buat `src/data/wilayah.js`
2. Jalankan SQL di Supabase dari **PROMPT 2A** → pastikan tabel siap
3. Jalankan **PROMPT 2B** → buat `src/lib/supabase.js`
4. Jalankan **PROMPT 2C** → update `ReportForm.jsx` pakai Supabase + wilayah
5. Jalankan **PROMPT 3** → buat `Peta.jsx` dengan laporan warga di atas peta
6. Jalankan **PROMPT 4** → tambahkan GPS ke form laporan

Setelah semua selesai, test flow:
- Buka app → isi form laporan (pilih kecamatan, kondisi, foto)
- Submit → cek tabel `laporan_banjir` di Supabase dashboard
- Buka halaman Peta → laporan harus muncul sebagai pin
- Submit laporan kedua → pin baru muncul otomatis tanpa refresh