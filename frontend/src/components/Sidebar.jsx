import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'

const navItems = [
  { to: '/', icon: 'dashboard', label: 'Dashboard', roles: ['admin','docente','estudiante'] },
  { to: '/rooms', icon: 'hotel', label: 'Tablero PMS', roles: ['admin','docente','estudiante'] },
  { to: '/reservations', icon: 'event_note', label: 'Reservaciones', roles: ['admin','docente','estudiante'] },
  { to: '/checkin', icon: 'login', label: 'Check-in / Check-out', roles: ['admin','docente','estudiante'] },
  { to: '/billing', icon: 'receipt_long', label: 'Facturación', roles: ['admin','docente','estudiante'] },
  { to: '/users', icon: 'people', label: 'Usuarios', roles: ['admin','docente'] },
  { to: '/simulador', icon: 'smart_toy', label: 'Simulador IA', roles: ['admin','docente','estudiante'] },
  { to: '/docente', icon: 'school', label: 'Panel Docente', roles: ['admin','docente'] },
]

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout, isAdmin, isDocente } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    toast.success('Sesión cerrada')
    navigate('/login')
  }

  const visibleItems = navItems.filter(item => item.roles.includes(user?.role))
  const initials = user?.full_name?.split(' ').map(n => n[0]).slice(0,2).join('') || '??'

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">🏨</div>
        <h1>HotelSim</h1>
        <p>Simulador Hotelero UNESUM</p>
      </div>

      <nav className="sidebar-nav">
        <span className="nav-section-label">Menú Principal</span>
        {visibleItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            onClick={onClose}
          >
            <span className="material-icons">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-card">
          <div className="user-avatar">{initials}</div>
          <div className="user-info">
            <div className="name">{user?.full_name}</div>
            <div className="role" style={{display:'flex', alignItems:'center', gap: 4}}>
              {user?.role} <span style={{background:'rgba(245,158,11,0.2)', color:'var(--gold)', padding:'2px 6px', borderRadius:10, fontSize:10, fontWeight:700}}>⭐ {user?.xp_points || 0} XP</span>
            </div>
          </div>
          <button className="btn-logout" onClick={handleLogout} title="Cerrar sesión">
            <span className="material-icons" style={{fontSize:'18px'}}>logout</span>
          </button>
        </div>
      </div>
    </aside>
  )
}
