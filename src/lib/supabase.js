import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.warn('[Supabase] VITE_SUPABASE_URL atau VITE_SUPABASE_ANON_KEY belum diset.')
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseKey || 'placeholder'
)

// ─── LAPORAN ──────────────────────────────────────────

export const submitLaporan = async ({ kecamatan_id, kecamatan_name, kondisi, kondisi_label, foto, lat, lng }) => {
  let foto_url = null

  if (foto) {
    const ext = foto.name.split('.').pop()
    const fileName = `laporan/${Date.now()}.${ext}`
    const { error: uploadError } = await supabase.storage
      .from('flood-photos')
      .upload(fileName, foto, { contentType: foto.type, upsert: false })

    if (!uploadError) {
      const { data } = supabase.storage.from('flood-photos').getPublicUrl(fileName)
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
    created_at: new Date().toISOString(),
  })
}

export const getLaporanTerbaru = async () => {
  const { data, error } = await supabase
    .from('laporan_banjir')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(20)
  return { data, error }
}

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

export const subscribeLaporan = (onNewReport) => {
  const channel = supabase
    .channel('laporan-realtime')
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'laporan_banjir',
    }, (payload) => onNewReport(payload.new))
    .subscribe()
  return channel
}

// ─── KECAMATAN STATUS ─────────────────────────────────

export const getKecamatanStatus = async () => {
  const { data, error } = await supabase
    .from('kecamatan_status')
    .select('*')
    .order('id')
  return { data, error }
}

export const subscribeKecamatanStatus = (onUpdate) => {
  const channel = supabase
    .channel('status-realtime')
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'kecamatan_status',
    }, (payload) => onUpdate(payload.new))
    .subscribe()
  return channel
}

// ─── HELPERS ──────────────────────────────────────────

export const getStatus = (water_level_cm) => {
  if (water_level_cm < 30) return 'AMAN'
  if (water_level_cm <= 70) return 'SIAGA'
  return 'BAHAYA'
}

export const getCityStatus = (list) => {
  if (list.some((k) => getStatus(k.water_level_cm) === 'BAHAYA')) return 'BAHAYA'
  if (list.some((k) => getStatus(k.water_level_cm) === 'SIAGA')) return 'SIAGA'
  return 'AMAN'
}

// ─── TREN / AGREGASI ──────────────────────────────────

export const getLaporanPerBulan = async () => {
  const { data, error } = await supabase
    .from('laporan_banjir')
    .select('created_at, kondisi, kecamatan_id')
    .order('created_at', { ascending: true })
  return { data, error }
}

// ─── KERUGIAN LAPORAN ─────────────────────────────────

export const submitKerugian = async (values, total) => {
  return await supabase.from('kerugian_laporan').insert({
    rumah_terendam: values.rumahTerendam,
    tinggi_genangan: values.tinggiGenangan,
    lama_banjir: values.lamaBanjir,
    motor_rusak: values.motorRusak,
    mobil_rusak: values.mobilRusak,
    umkm_terdampak: values.umkmTerdampak,
    hari_kerja_hilang: values.hariKerjaHilang,
    warga_terdampak: values.wargaTerdampak,
    total_kerugian: total,
    created_at: new Date().toISOString(),
  })
}

export const getKerugianStats = async () => {
  const { data, error } = await supabase
    .from('kerugian_laporan')
    .select('total_kerugian, warga_terdampak, created_at')
    .order('created_at', { ascending: false })
  return { data, error }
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
