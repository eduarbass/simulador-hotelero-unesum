import { useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Sidebar from './components/Sidebar'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Rooms from './pages/Rooms'
import Reservations from './pages/Reservations'
import CheckIn from './pages/CheckIn'
import Billing from './pages/Billing'
import Users from './pages/Users'
import SimuladorIA from './pages/SimuladorIA'
import PanelDocente from './pages/PanelDocente'
function PageHeader({ title, subtitle, onToggleMenu }) {
  return (
    <div className="page-header">
      <button className="mobile-menu-btn" onClick={onToggleMenu}>
        <span className="material-icons">menu</span>
      </button>
      <div>
        <div className="page-title">{title}</div>
        {subtitle && <div className="page-subtitle">{subtitle}</div>}
      </div>
    </div>
  )
}

function AppLayout() {
  const { user } = useAuth()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  if (!user) return <Navigate to="/login" replace />

  const pageMeta = {
    '/': { title: 'Dashboard', subtitle: 'Resumen general del hotel' },
    '/rooms': { title: 'Tablero PMS', subtitle: 'Estado de habitaciones en tiempo real' },
    '/reservations': { title: 'Reservaciones', subtitle: 'Gestión de reservas y huéspedes' },
    '/checkin': { title: 'Check-in / Check-out', subtitle: 'Movimientos del día' },
    '/billing': { title: 'Facturación', subtitle: 'Cargos y emisión de facturas' },
    '/users': { title: 'Usuarios', subtitle: 'Gestión de usuarios del sistema' },
    '/simulador': { title: 'Simulador IA', subtitle: 'Atención a huéspedes virtuales' },
    '/docente': { title: 'Panel Docente', subtitle: 'Calificaciones y auditoría' },
  }

  const meta = pageMeta[location.pathname] || { title: 'HotelSim', subtitle: '' }

  return (
    <div className="app-layout">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {sidebarOpen && <div className="modal-overlay" style={{zIndex:90}} onClick={() => setSidebarOpen(false)}></div>}
      <div className="main-content">
        <PageHeader title={meta.title} subtitle={meta.subtitle} onToggleMenu={() => setSidebarOpen(true)} />
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/rooms" element={<Rooms />} />
          <Route path="/reservations" element={<Reservations />} />
          <Route path="/checkin" element={<CheckIn />} />
          <Route path="/billing" element={<Billing />} />
          <Route path="/users" element={
            <ProtectedRoute roles={['admin', 'docente']}>
              <Users />
            </ProtectedRoute>
          } />
          <Route path="/simulador" element={<SimuladorIA />} />
          <Route path="/docente" element={
            <ProtectedRoute roles={['admin', 'docente']}>
              <PanelDocente />
            </ProtectedRoute>
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#1e293b',
              color: '#f1f5f9',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '10px',
              fontSize: '14px',
            },
            success: { iconTheme: { primary: '#10b981', secondary: '#f1f5f9' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#f1f5f9' } },
          }}
        />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/*" element={<AppLayout />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
