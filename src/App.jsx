import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Peta = lazy(() => import('./pages/Peta'))
const Kalkulator = lazy(() => import('./pages/Kalkulator'))
const Tren = lazy(() => import('./pages/Tren'))

function Loading() {
  return (
    <div className="flex items-center justify-center h-40 text-accent font-mono text-sm animate-pulse">
      Memuat...
    </div>
  )
}

function Footer() {
  return (
    <footer className="border-t border-border py-4 px-4 text-center text-xs text-gray-600 font-mono mt-8">
      <p>Dibuat oleh warga Cilegon · Data: BPBD, BMKG, Groundsource Dataset (Zenodo)</p>
      <p className="mt-1">Bukan afiliasi pemerintah · cilegon-banjir.id</p>
    </footer>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-bg">
        <Navbar />
        <main className="flex-1">
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/peta" element={<Peta />} />
              <Route path="/kalkulator" element={<Kalkulator />} />
              <Route path="/tren" element={<Tren />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  )
}
