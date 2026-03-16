import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Menu, X, Droplets } from 'lucide-react'

const links = [
  { to: '/', label: 'Dashboard' },
  { to: '/peta', label: 'Peta' },
  { to: '/kalkulator', label: 'Kalkulator' },
  { to: '/tren', label: 'Tren' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  const navLinkClass = ({ isActive }) =>
    `text-sm font-mono transition-colors px-1 py-0.5 border-b-2 ${
      isActive
        ? 'text-accent border-accent'
        : 'text-gray-400 border-transparent hover:text-white hover:border-gray-600'
    }`

  const handleReport = () => {
    navigate('/')
    setTimeout(() => {
      document.getElementById('laporkan')?.scrollIntoView({ behavior: 'smooth' })
    }, 100)
    setOpen(false)
  }

  return (
    <nav className="sticky top-0 z-50 bg-bg/95 backdrop-blur border-b border-border">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        {/* Logo */}
        <NavLink to="/" className="flex items-center gap-2">
          <Droplets className="w-5 h-5 text-accent" />
          <span className="font-display font-bold text-white tracking-widest text-sm md:text-base">
            CILEGON BANJIR WATCH
          </span>
        </NavLink>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-6">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={navLinkClass} end={l.to === '/'}>
              {l.label}
            </NavLink>
          ))}
          <button
            onClick={handleReport}
            className="ml-2 px-4 py-1.5 rounded bg-accent text-bg font-mono font-semibold text-sm hover:bg-accent-dim transition-colors"
          >
            Laporkan
          </button>
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden text-gray-400 hover:text-white"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile dropdown */}
      {open && (
        <div className="md:hidden border-t border-border bg-surface px-4 py-3 flex flex-col gap-4">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              className={navLinkClass}
              onClick={() => setOpen(false)}
            >
              {l.label}
            </NavLink>
          ))}
          <button
            onClick={handleReport}
            className="w-full px-4 py-2 rounded bg-accent text-bg font-mono font-semibold text-sm hover:bg-accent-dim transition-colors"
          >
            Laporkan Banjir
          </button>
        </div>
      )}
    </nav>
  )
}
