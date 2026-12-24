import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom'
import LandingPage from './pages/LandingPage'

const Guide = lazy(() => import('./pages/Guide'))
const MainLayout = lazy(() => import('./layouts/MainLayout'))
const Dashboard = lazy(() => import('./pages/DashboardPage'))
const Equipment = lazy(() => import('./pages/Equipment'))
const Instruments = lazy(() => import('./pages/Instruments'))
const Channels = lazy(() => import('./pages/Channels'))
const Alarms = lazy(() => import('./pages/Alarms'))
const Simulation = lazy(() => import('./pages/Simulation'))
const Maintenance = lazy(() => import('./pages/Maintenance'))
const Team = lazy(() => import('./pages/Team'))
const Plants = lazy(() => import('./pages/Plants'))
const Reports = lazy(() => import('./pages/Reports'))

export default function App() {
  return (
    <BrowserRouter>
      <Suspense
        fallback={
          <p className="p-8" role="status">
            Opening PlantPulse…
          </p>
        }
      >
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/docs" element={<Guide />} />
          <Route path="/demo" element={<MainLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="plants" element={<Plants />} />
            <Route path="team" element={<Team />} />
            <Route path="equipment" element={<Equipment />} />
            <Route path="instruments" element={<Instruments />} />
            <Route path="io-management" element={<Channels />} />
            <Route path="alarms" element={<Alarms />} />
            <Route path="simulation" element={<Simulation />} />
            <Route path="maintenance" element={<Maintenance />} />
            <Route path="reports" element={<Reports />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
