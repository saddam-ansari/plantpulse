import { BrowserRouter, Route, Routes } from 'react-router-dom'

import MainLayout from './layouts/MainLayout'
import LandingPage from './pages/LandingPage'
import DashboardPage from './pages/DashboardPage'
import PlaceholderPage from './pages/PlaceholderPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/demo" element={<MainLayout />}>
          <Route index element={<DashboardPage />} />
          <Route
            path="equipment"
            element={
              <PlaceholderPage
                title="Equipment Management"
                description="Manage virtual pumps, motors, valves and tanks."
              />
            }
          />
          <Route
            path="instruments"
            element={
              <PlaceholderPage
                title="Instrument Management"
                description="Manage virtual pressure, temperature, level and flow instruments."
              />
            }
          />
          <Route
            path="io-management"
            element={
              <PlaceholderPage
                title="I/O Management"
                description="Configure simulated analog and digital input/output channels."
              />
            }
          />
          <Route
            path="alarms"
            element={
              <PlaceholderPage
                title="Alarm Management"
                description="Monitor and review simulated process alarms."
              />
            }
          />
          <Route
            path="simulation"
            element={
              <PlaceholderPage
                title="Simulation"
                description="Explore isolated virtual plant simulations."
              />
            }
          />
          <Route
            path="maintenance"
            element={
              <PlaceholderPage
                title="Maintenance"
                description="Manage virtual equipment maintenance and calibration."
              />
            }
          />
          <Route
            path="reports"
            element={
              <PlaceholderPage
                title="Reports"
                description="Review simulated process measurements and activity reports."
              />
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App