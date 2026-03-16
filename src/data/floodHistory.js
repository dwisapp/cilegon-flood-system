export const floodHistory = [
  { year: 2020, events: 4, affected: 1200, notable: 'Banjir Februari 2020, Ciwandan terendam 3 hari' },
  { year: 2021, events: 6, affected: 2100, notable: 'Banjir besar Januari–Maret, 6 kecamatan terdampak' },
  { year: 2022, events: 5, affected: 1800, notable: 'Drainase sekitar PT Krakatau Steel jebol' },
  { year: 2023, events: 7, affected: 3200, notable: 'Banjir terparah dalam 3 tahun, 3.200 jiwa mengungsi' },
  { year: 2024, events: 9, affected: 4100, notable: 'Rekord 9 kejadian — frekuensi naik drastis' },
  { year: 2025, events: 11, affected: 5800, notable: 'Frekuensi tertinggi, puncak banjir Januari & Maret' },
]

export const majorEvents = [
  {
    date: '2026-01-15',
    title: 'Banjir Besar Januari 2026',
    description: '3.509 jiwa terdampak, ribuan rumah terendam di Ciwandan dan Citangkil',
    affected: 3509,
    kecamatan: ['Ciwandan', 'Citangkil', 'Cibeber'],
  },
  {
    date: '2025-03-08',
    title: 'Banjir Maret 2025',
    description: 'Hujan 12 jam non-stop, drainase kota lumpuh total',
    affected: 2100,
    kecamatan: ['Jombang', 'Cibeber', 'Grogol'],
  },
  {
    date: '2024-12-27',
    title: 'Banjir Akhir Tahun 2024',
    description: 'Air meluap dari Kali Cilegon, jalan arteri terputus',
    affected: 1800,
    kecamatan: ['Ciwandan', 'Grogol'],
  },
  {
    date: '2024-02-14',
    title: 'Banjir Februari 2024',
    description: 'Pagar PT Krakatau Steel dituding hambat aliran air ke laut',
    affected: 2400,
    kecamatan: ['Ciwandan', 'Citangkil'],
  },
  {
    date: '2023-11-30',
    title: 'Banjir November 2023',
    description: 'Banjir di tengah musim kemarau akibat saluran mampet',
    affected: 900,
    kecamatan: ['Jombang', 'Purwakarta'],
  },
]

export const scenarios = {
  januari2026: {
    label: 'Banjir Januari 2026',
    rumahTerendam: 876,
    tinggiGenangan: 80,
    lamaBanjir: 18,
    motorRusak: 320,
    mobilRusak: 87,
    umkmTerdampak: 245,
    hariKerjaHilang: 3,
    wargaTerdampak: 3509,
  },
  maret2026: {
    label: 'Banjir Maret 2026',
    rumahTerendam: 420,
    tinggiGenangan: 60,
    lamaBanjir: 10,
    motorRusak: 150,
    mobilRusak: 40,
    umkmTerdampak: 120,
    hariKerjaHilang: 2,
    wargaTerdampak: 1800,
  },
  simulasiBesar: {
    label: 'Simulasi Banjir Besar',
    rumahTerendam: 2500,
    tinggiGenangan: 150,
    lamaBanjir: 48,
    motorRusak: 1000,
    mobilRusak: 250,
    umkmTerdampak: 500,
    hariKerjaHilang: 7,
    wargaTerdampak: 12000,
  },
}
