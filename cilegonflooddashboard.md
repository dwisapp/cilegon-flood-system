# Cilegon Flood Watch — Vibe Coding Instructions

## Project Overview

Build a **public-facing flood monitoring web app** for Kota Cilegon, Banten, Indonesia.
The goal is to create something so visually compelling and data-driven that it pressures
the local government (Pemkot Cilegon) to act — through public shaming, media attention,
and undeniable data.

**Live URL target**: `cilegon-banjir.id` or similar  
**Stack**: React + Tailwind CSS + Leaflet.js  
**Deploy**: Vercel (free tier)  
**Language**: Bahasa Indonesia (UI), English (code)

---

## Design Direction

**Aesthetic**: Dark, urgent, data-journalism style — think floodwater meets Bloomberg terminal.
- Dark background (#0a0f14) with electric blue/cyan accents
- Monospace font for numbers (JetBrains Mono or similar)
- Display font: something bold and condensed (Barlow Condensed, Oswald)
- Red/amber/green for status badges — high contrast, no ambiguity
- Subtle animated elements: pulsing status dots, rising water level indicators
- Map as the hero element — full width, dark tiles (CartoDB Dark Matter)

**Tone**: Serious, urgent, credible — like a newsroom war room, not a government portal.
This is a civic tech tool built BY warga, FOR warga.

---

## App Structure (4 Features, 1 App)

### Feature 1 — Dashboard Real-time (MVP, build first)
**Route**: `/` (homepage)

Hero section with:
- City-wide flood status banner: `AMAN` / `SIAGA` / `BAHAYA` — full-width, color-coded
- Last updated timestamp
- 4 status cards, one per kecamatan rawan:
  - Ciwandan
  - Cibeber
  - Jombang
  - Grogol
- Each card shows: status badge, last report time, water level indicator (visual bar)
- "Laporkan Banjir" button — opens simple form (kecamatan + foto + deskripsi)
- Recent reports feed (crowdsourced, card list)
- Share button — copies URL with current status for WhatsApp/Twitter

**Data source (MVP — no backend needed)**:
Use static JSON that mimics real data. Structure:
```json
{
  "updated_at": "2026-03-16T08:30:00+07:00",
  "city_status": "SIAGA",
  "kecamatan": [
    {
      "name": "Ciwandan",
      "status": "BAHAYA",
      "water_level_cm": 85,
      "last_report": "2026-03-16T08:15:00+07:00",
      "reports_today": 12
    },
    {
      "name": "Cibeber",
      "status": "SIAGA",
      "water_level_cm": 45,
      "last_report": "2026-03-16T07:50:00+07:00",
      "reports_today": 5
    },
    {
      "name": "Jombang",
      "status": "SIAGA",
      "water_level_cm": 40,
      "last_report": "2026-03-16T08:00:00+07:00",
      "reports_today": 3
    },
    {
      "name": "Grogol",
      "status": "AMAN",
      "water_level_cm": 10,
      "last_report": "2026-03-16T06:00:00+07:00",
      "reports_today": 0
    }
  ]
}
```

Status logic:
- `AMAN` = green = water_level_cm < 30
- `SIAGA` = amber = water_level_cm 30–70
- `BAHAYA` = red = water_level_cm > 70

City status = worst of all kecamatan.

---

### Feature 2 — Peta Risiko Banjir
**Route**: `/peta`

- Full-screen interactive map using **Leaflet.js** with CartoDB Dark Matter tiles
- Overlay: GeoJSON of Cilegon kelurahan boundaries (43 kelurahan)
- Color each kelurahan by flood risk:
  - Merah tua = sering banjir (Kepuh, Tegalratu, Kebonsari, Citangkil, dll)
  - Oranye = risiko sedang
  - Hijau = risiko rendah
- Click kelurahan → popup shows: nama, total kejadian banjir historis, status hari ini
- Toggle layer: "Infrastruktur Bermasalah" — markers for:
  - Lokasi pagar PT Krakatau Steel (penghambat aliran air)
  - Titik drainase mampet
  - Titik bangunan liar di atas saluran air
- Legend panel (bottom left)
- Search bar: "cari kelurahan..."

**GeoJSON source**: Use OpenStreetMap data for Cilegon kelurahan boundaries.
Fallback: use simple circle markers at kecamatan centroids if GeoJSON not available.

Cilegon approximate center: `lat: -6.0020, lng: 106.0451`

Kecamatan centroids (approximate):
```js
const kecamatanData = [
  { name: "Ciwandan", lat: -6.0400, lng: 105.9800, risk: "high", floods: 47 },
  { name: "Citangkil", lat: -6.0150, lng: 106.0100, risk: "high", floods: 38 },
  { name: "Cibeber", lat: -6.0100, lng: 106.0600, risk: "medium", floods: 22 },
  { name: "Jombang", lat: -6.0000, lng: 106.0800, risk: "medium", floods: 18 },
  { name: "Grogol", lat: -5.9800, lng: 106.0300, risk: "low", floods: 8 },
  { name: "Pulomerak", lat: -5.9200, lng: 105.9500, risk: "low", floods: 5 },
  { name: "Purwakarta", lat: -6.0300, lng: 106.0900, risk: "medium", floods: 15 },
  { name: "Gerogol", lat: -5.9900, lng: 106.0200, risk: "low", floods: 6 }
];
```

---

### Feature 3 — Kalkulator Kerugian Ekonomi
**Route**: `/kalkulator`

Interactive calculator — input parameter, output total kerugian dalam Rupiah.

**Input sliders/fields**:
| Parameter | Default | Range |
|---|---|---|
| Jumlah rumah terendam | 500 | 0–5000 |
| Tinggi genangan rata-rata (cm) | 60 | 10–200 |
| Lama banjir (jam) | 12 | 1–72 |
| Jumlah kendaraan roda 2 rusak | 200 | 0–2000 |
| Jumlah kendaraan roda 4 rusak | 50 | 0–500 |
| Jumlah UMKM terdampak | 100 | 0–1000 |
| Hari kerja hilang (per orang) | 2 | 0–14 |
| Jumlah warga terdampak | 2000 | 0–50000 |

**Calculation logic**:
```js
const kerugianRumah = rumahTerendam * (tinggiGenangan / 100) * 5_000_000
const kerugianMotor = motorRusak * 3_000_000
const kerugianMobil = mobilRusak * 15_000_000
const kerugianUMKM = umkmTerdampak * hariKerjaHilang * 500_000
const kerugianWarga = wargaTerdampak * hariKerjaHilang * 150_000
const totalKerugian = kerugianRumah + kerugianMotor + kerugianMobil + kerugianUMKM + kerugianWarga
```

**Output display**:
- Big number: total kerugian (animated counter)
- Breakdown bar chart per kategori
- **The money shot**: comparison card:
  > "Kerugian 1x banjir: **Rp X Miliar**  
  > Biaya sistem EWS Cilegon: **Rp 530 Juta**  
  > EWS terbayar dalam: **X kejadian banjir**"
- Share button: "Bagikan ke media sosial"

**Pre-set scenarios** (buttons at top):
- "Banjir Januari 2026" → load data aktual
- "Banjir Maret 2026" → load data aktual
- "Simulasi banjir besar" → worst case

---

### Feature 4 — Tren Historis
**Route**: `/tren`

Charts showing historical flood patterns for Cilegon/Banten.

**Data**: Use static/hardcoded data based on known incidents from news sources.

```js
const floodHistory = [
  { year: 2020, events: 4, affected: 1200 },
  { year: 2021, events: 6, affected: 2100 },
  { year: 2022, events: 5, affected: 1800 },
  { year: 2023, events: 7, affected: 3200 },
  { year: 2024, events: 9, affected: 4100 },
  { year: 2025, events: 11, affected: 5800 },
]
```

**Charts** (use Recharts or Chart.js):
1. Bar chart: jumlah kejadian per tahun — tren naik
2. Line chart: jumlah warga terdampak per tahun
3. Timeline: kejadian banjir besar dengan brief deskripsi

**Key callout**: "Frekuensi banjir naik 175% dalam 5 tahun terakhir"

---

## Navigation

Simple top navbar:
```
[Logo: CILEGON BANJIR WATCH] [Dashboard] [Peta] [Kalkulator] [Tren] [Laporkan]
```

Mobile: hamburger menu.

Footer:
```
Dibuat oleh warga Cilegon · Data: BPBD, BMKG, Groundsource Dataset (Zenodo)
Bukan afiliasi pemerintah · cilegon-banjir.id
```

---

## Component Priorities (Build Order)

1. **StatusBadge** — `AMAN/SIAGA/BAHAYA` badge component, reusable
2. **KecamatanCard** — card with status, water level bar, report count
3. **HeroStatus** — full-width city status banner
4. **FloodMap** — Leaflet map with risk overlay
5. **EconomicCalculator** — slider-based calculator with live output
6. **TrendCharts** — historical charts

---

## Key Messages to Embed in UI

These copy lines should appear naturally in the app:

- *"Sistem peringatan dini bisa dibangun dengan Rp 530 Juta — kurang dari 0,025% APBD Cilegon"*
- *"Banjir Januari 2026: 3.509 jiwa terdampak, ribuan rumah terendam"*
- *"Cilegon belum memiliki sistem peringatan dini banjir resmi"*
- *"Data ini dikumpulkan dari laporan warga dan berita publik"*

---

## Tech Stack Detail

```
react
react-router-dom
tailwindcss
leaflet + react-leaflet
recharts (atau chart.js)
framer-motion (animasi)
lucide-react (icons)
date-fns (format tanggal)
```

---

## Folder Structure

```
src/
  components/
    StatusBadge.jsx
    KecamatanCard.jsx
    HeroStatus.jsx
    FloodMap.jsx
    EconomicCalculator.jsx
    TrendCharts.jsx
    Navbar.jsx
  pages/
    Dashboard.jsx
    Peta.jsx
    Kalkulator.jsx
    Tren.jsx
  data/
    floodStatus.json       ← data status real-time (mock)
    floodHistory.js        ← data historis
    kecamatanData.js       ← koordinat & risk level
  App.jsx
  main.jsx
```

---

## Notes for Claude (AI Model)

- Prioritas: **fungsional dulu, cantik kemudian** — tapi tetap dark theme dari awal
- Semua teks UI dalam **Bahasa Indonesia**
- Gunakan data mock/static untuk MVP — tidak perlu backend
- Komponen harus **mobile-first** — mayoritas warga akses via HP
- Animasi: subtle saja — pulsing dot untuk status BAHAYA, counter animation untuk angka
- Accessibility: kontras warna tinggi (dark bg + bright text)
- Setiap halaman harus bisa di-screenshot dan langsung paham isinya (shareable)
- Tambahkan **watermark halus** di pojok: "cilegon-banjir.id" agar viral dengan atribusi

---

## Impact Goals

Aplikasi ini berhasil jika:
1. Warga share screenshot saat banjir terjadi
2. Wartawan lokal/nasional meliput karena ada angka kerugian yang konkret  
3. Anggota DPRD Cilegon malu karena data ini publik
4. Pemkot Cilegon akhirnya mengalokasikan anggaran EWS

**Tagline**: *"Data banjir Cilegon, untuk warga Cilegon."*