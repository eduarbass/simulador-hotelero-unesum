import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import API from '../api/client'
import { useAuth } from '../contexts/AuthContext'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

const statusColors = { pending: 'orange', confirmed: 'blue', checked_in: 'green', checked_out: 'gray', cancelled: 'red', no_show: 'red' }
const statusLabels = { pending: 'Pendiente', confirmed: 'Confirmada', checked_in: 'Check-in', checked_out: 'Check-out', cancelled: 'Cancelada', no_show: 'No Show' }

export default function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [activity, setActivity] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      API.get('/dashboard/stats'),
      API.get('/dashboard/recent-activity'),
    ]).then(([s, a]) => {
      setStats(s.data)
      setActivity(a.data)
    }).finally(() => setLoading(false))
  }, [])

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Buenos días'
    if (h < 18) return 'Buenas tardes'
    return 'Buenas noches'
  }

  const formatDate = (d) => {
    try { return format(new Date(d), 'dd MMM', { locale: es }) } catch { return d }
  }

  if (loading) return (
    <div className="loading-spinner" style={{ minHeight: '60vh' }}>
      <div className="spinner" />
      <span>Cargando dashboard...</span>
    </div>
  )

  return (
    <div className="page-body">
      {/* Welcome */}
      <div className="card" style={{
        marginBottom: 24, padding: '24px 28px',
        background: 'linear-gradient(135deg, rgba(240,165,0,0.12) 0%, rgba(13,148,136,0.08) 100%)',
        borderColor: 'rgba(240,165,0,0.2)',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16
      }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>
            {greeting()}, {user?.full_name?.split(' ')[0]} 👋
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
            {format(new Date(), "EEEE d 'de' MMMM, yyyy", { locale: es })} ·
            Simulador Hotelero UNESUM
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/checkin" className="btn btn-secondary btn-sm">
            <span className="material-icons" style={{ fontSize: 16 }}>login</span>
            Check-in / out
          </Link>
          <Link to="/reservations" className="btn btn-primary btn-sm">
            <span className="material-icons" style={{ fontSize: 16 }}>add</span>
            Nueva Reserva
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      {stats && (
        <>
          <div className="grid grid-4" style={{ marginBottom: 16 }}>
            {[
              { label: 'Total Habitaciones', value: stats.total_rooms, icon: 'hotel', color: 'gold' },
              { label: 'Disponibles', value: stats.available_rooms, icon: 'check_circle', color: 'green' },
              { label: 'Ocupadas', value: stats.occupied_rooms, icon: 'bed', color: 'red' },
              { label: 'Reservadas', value: stats.reserved_rooms, icon: 'event', color: 'blue' },
            ].map(s => (
              <div key={s.label} className="card stat-card">
                <div className={`stat-icon ${s.color}`}><span className="material-icons">{s.icon}</span></div>
                <div>
                  <div className="stat-value">{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-3" style={{ marginBottom: 24 }}>
            {[
              { label: 'Check-ins Hoy', value: stats.todays_checkins, icon: 'login', color: 'green' },
              { label: 'Check-outs Hoy', value: stats.todays_checkouts, icon: 'logout', color: 'blue' },
              { label: 'Reservas Activas', value: stats.active_reservations, icon: 'assignment', color: 'teal' },
            ].map(s => (
              <div key={s.label} className="card stat-card">
                <div className={`stat-icon ${s.color}`}><span className="material-icons">{s.icon}</span></div>
                <div>
                  <div className="stat-value">{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Occupancy Bar */}
          <div className="card" style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>Tasa de Ocupación</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  {stats.occupied_rooms + stats.reserved_rooms} de {stats.total_rooms} habitaciones
                </div>
              </div>
              <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--gold)' }}>
                {stats.occupancy_rate}%
              </div>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${stats.occupancy_rate}%` }} />
            </div>
            <div className="legend" style={{ marginTop: 12, marginBottom: 0 }}>
              {[
                ['available', 'Disponible', stats.available_rooms],
                ['occupied', 'Ocupada', stats.occupied_rooms],
                ['reserved', 'Reservada', stats.reserved_rooms],
                ['maintenance', 'Mantenimiento', stats.maintenance_rooms],
              ].map(([status, label, count]) => (
                <div key={status} className="legend-item">
                  <div className={`legend-dot dot-${status}`} />
                  {label}: <strong style={{ color: 'var(--text-primary)' }}>{count}</strong>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Quick Access */}
      <div className="grid grid-3" style={{ marginBottom: 24 }}>
        {[
          { to: '/rooms', icon: '🏨', title: 'Tablero PMS', desc: 'Ver estado de todas las habitaciones', color: 'rgba(240,165,0,0.08)' },
          { to: '/reservations', icon: '📋', title: 'Reservaciones', desc: 'Gestionar llegadas y reservas', color: 'rgba(59,130,246,0.08)' },
          { to: '/checkin', icon: '🛎️', title: 'Check-in / out', desc: 'Movimientos del día de hoy', color: 'rgba(16,185,129,0.08)' },
        ].map(item => (
          <Link key={item.to} to={item.to} className="card" style={{
            textDecoration: 'none', background: item.color,
            display: 'flex', alignItems: 'center', gap: 16
          }}>
            <span style={{ fontSize: 32 }}>{item.icon}</span>
            <div>
              <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{item.title}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{item.desc}</div>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent Activity */}
      <div>
        <h3 className="section-title" style={{ marginBottom: 16 }}>Actividad Reciente</h3>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Reserva</th><th>Huésped</th><th>Habitación</th>
                <th>Check-in</th><th>Check-out</th><th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {activity.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                  Sin actividad reciente
                </td></tr>
              ) : activity.map(r => (
                <tr key={r.id}>
                  <td><strong>#{r.id}</strong></td>
                  <td>{r.guest_name}</td>
                  <td><strong>{r.room}</strong></td>
                  <td>{formatDate(r.check_in)}</td>
                  <td>{formatDate(r.check_out)}</td>
                  <td><span className={`badge badge-${statusColors[r.status]}`}>{statusLabels[r.status]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
