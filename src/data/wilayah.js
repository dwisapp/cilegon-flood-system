export const kecamatan = [
  {
    id: 'ciwandan',
    code: '367201',
    name: 'Ciwandan',
    lat: -6.0400,
    lng: 105.9800,
    kelurahan: ['Tegal Ratu', 'Kebon Tatar', 'Randakari', 'Banjar Negara', 'Gunungsugih', 'Kepuh'],
  },
  {
    id: 'citangkil',
    code: '367202',
    name: 'Citangkil',
    lat: -6.0150,
    lng: 106.0100,
    kelurahan: ['Citangkil', 'Kebonsari', 'Warnasari', 'Samangraya', 'Tamanbaru', 'Lebakdenok', 'Dringo'],
  },
  {
    id: 'pulomerak',
    code: '367203',
    name: 'Pulomerak',
    lat: -5.9200,
    lng: 105.9500,
    kelurahan: ['Suralaya', 'Mekarsari', 'Lebak Gede', 'Waringin Kurung', 'Tamansari'],
  },
  {
    id: 'purwakarta',
    code: '367204',
    name: 'Purwakarta',
    lat: -6.0300,
    lng: 106.0900,
    kelurahan: ['Purwakarta', 'Kotabumi', 'Pabean', 'Kepuh Sari', 'Kedaleman'],
  },
  {
    id: 'grogol',
    code: '367205',
    name: 'Grogol',
    lat: -5.9800,
    lng: 106.0300,
    kelurahan: ['Grogol', 'Kubangsari', 'Rawa Arum', 'Gerem', 'Tuwel'],
  },
  {
    id: 'jombang',
    code: '367206',
    name: 'Jombang',
    lat: -6.0000,
    lng: 106.0800,
    kelurahan: ['Jombang Wetan', 'Masigit', 'Gedong Dalem', 'Sukmajaya', 'Panggung Rawi'],
  },
  {
    id: 'cibeber',
    code: '367207',
    name: 'Cibeber',
    lat: -6.0100,
    lng: 106.0600,
    kelurahan: ['Cibeber', 'Kalitimbang', 'Cikerai', 'Bulakan', 'Karang Asem', 'Jayamukti'],
  },
  {
    id: 'gerogol',
    code: '367208',
    name: 'Gerogol',
    lat: -5.9900,
    lng: 106.0200,
    kelurahan: ['Gerogol', 'Kotabumi Baru', 'Sumur Pecung', 'Simpang', 'Cilegon'],
  },
]

export const getKecamatan = (id) => kecamatan.find((k) => k.id === id)

export const namaKecamatan = kecamatan.map((k) => ({ id: k.id, name: k.name }))
