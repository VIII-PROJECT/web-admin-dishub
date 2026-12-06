import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './lib/auth.jsx'
import Layout from './components/Layout.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import DamageReports from './pages/DamageReports.jsx'
import WorkshopApprovals from './pages/WorkshopApprovals.jsx'
import RampCheck from './pages/RampCheck.jsx'
import FuelReports from './pages/FuelReports.jsx'
import MasterData from './pages/MasterData.jsx'

function Protected({ children }) {
  const { user } = useAuth()
  return user ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/damage-reports" element={<DamageReports />} />
        <Route path="/workshop-approvals" element={<WorkshopApprovals />} />
        <Route path="/ramp-check" element={<RampCheck />} />
        <Route path="/fuel-reports" element={<FuelReports />} />
        <Route path="/master-data" element={<MasterData />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
