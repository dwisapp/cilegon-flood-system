import { format } from 'date-fns'
import { id } from 'date-fns/locale'
import { AlertTriangle, CheckCircle, AlertCircle, Share2 } from 'lucide-react'

const STATUS_CONFIG = {
  BAHAYA: {
    bg: 'bg-red-950/80',
    border: 'border-red-600',
    text: 'text-red-400',
    icon: AlertTriangle,
    tagline: 'Banjir aktif terdeteksi — waspada dan hindari daerah rawan',
    glow: 'shadow-[0_0_60px_rgba(239,68,68,0.15)]',
  },
  SIAGA: {
    bg: 'bg-amber-950/60',
    border: 'border-amber-500',
    text: 'text-amber-400',
    icon: AlertCircle,
    tagline: 'Beberapa wilayah dalam kondisi waspada — pantau terus',
    glow: 'shadow-[0_0_60px_rgba(245,158,11,0.1)]',
  },
  AMAN: {
    bg: 'bg-green-950/50',
    border: 'border-green-600',
    text: 'text-green-400',
    icon: CheckCircle,
    tagline: 'Kondisi aman — tidak ada laporan banjir aktif',
    glow: '',
  },
}

export default function HeroStatus({ status, updatedAt }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.AMAN
  const Icon = config.icon

  const formattedTime = format(new Date(updatedAt), "d MMMM yyyy, HH:mm 'WIB'", { locale: id })

  const handleShare = () => {
    const text = `Status banjir Cilegon: ${status}\nDiperbarui: ${formattedTime}\n${window.location.href}`
    if (navigator.share) {
      navigator.share({ title: 'Status Banjir Cilegon', text, url: window.location.href })
    } else {
      navigator.clipboard.writeText(text)
      alert('Link disalin ke clipboard!')
    }
  }

  return (
    <div className={`w-full border-y ${config.border} ${config.bg} ${config.glow} py-6 px-4 md:px-8`}>
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Icon className={`w-10 h-10 md:w-12 md:h-12 ${config.text} flex-shrink-0`} />
            <div>
              <div className="flex items-center gap-3">
                <span className={`font-display font-black text-4xl md:text-5xl tracking-wider ${config.text}`}>
                  {status}
                </span>
                {status === 'BAHAYA' && (
                  <span className="relative flex h-4 w-4">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500" />
                  </span>
                )}
              </div>
              <p className="text-gray-300 text-sm md:text-base mt-1">{config.tagline}</p>
            </div>
          </div>

          <div className="flex flex-col items-start md:items-end gap-2">
            <p className="text-xs text-gray-500 font-mono">
              Diperbarui: <span className="text-gray-300">{formattedTime}</span>
            </p>
            <button
              onClick={handleShare}
              className="flex items-center gap-2 px-3 py-1.5 rounded border border-border text-xs text-gray-300 hover:border-accent hover:text-accent transition-colors font-mono"
            >
              <Share2 className="w-3.5 h-3.5" />
              Bagikan Status
            </button>
          </div>
        </div>

        {/* Key message */}
        <div className="mt-4 pt-4 border-t border-white/5 text-xs text-gray-500 font-mono">
          ⚠ Cilegon belum memiliki sistem peringatan dini banjir resmi — data ini dikumpulkan dari laporan warga
        </div>
      </div>
    </div>
  )
}
