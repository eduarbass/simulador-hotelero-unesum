import { useState, useEffect } from 'react'
import API from '../api/client'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import toast from 'react-hot-toast'

const statusColors = { pending:'orange', confirmed:'blue', checked_in:'green', checked_out:'gray', cancelled:'red', no_show:'red' }
const statusLabels = { pending:'Pendiente', confirmed:'Confirmada', checked_in:'En Hotel', checked_out:'Check-out', cancelled:'Cancelada', no_show:'No Show' }

export default function CheckIn() {
  const [today, setToday] = useState({})
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await API.get('/checkin/today')
      setToday(data)
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const doCheckin = async (id) => {
    setProcessing(id)
    try {
      await API.post(`/checkin/${id}/checkin`)
      toast.success('✅ Check-in realizado exitosamente')
      load()
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Error al hacer check-in')
    } finally { setProcessing(null) }
  }

  const doCheckout = async (id) => {
    setProcessing(id)
    try {
      await API.post(`/checkin/${id}/checkout`)
      toast.success('✅ Check-out realizado exitosamente')
      load()
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Error al hacer check-out')
    } finally { setProcessing(null) }
  }

  const formatDate = (d) => {
    try { return format(new Date(d + 'T12:00:00'), 'dd MMM yyyy', { locale: es }) } catch { return d }
  }

  const ReservationCard = ({ res, type }) => (
    <div className="card" style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 16 }}>
      <div style={{
        width: 56, height: 56, borderRadius: 10, flexShrink: 0,
        background: type === 'checkin' ? 'rgba(16,185,129,0.15)' : 'rgba(59,130,246,0.15)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26
      }}>
        {type === 'checkin' ? '🛎️' : '🏁'}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 15 }}>
          {res.guest?.first_name} {res.guest?.last_name}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
          Hab. <strong style={{ color: 'var(--text-secondary)' }}>{res.room?.number}</strong> · {res.room?.type} ·
          Doc: {res.guest?.document_number}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
          {formatDate(res.check_in_date)} → {formatDate(res.check_out_date)} · {res.total_nights} noche(s)
        </div>
      </div>
      <div style={{ textAlign: 'right' }}>
        <div style={{ color: 'var(--gold)', fontWeight: 700, marginBottom: 8 }}>
          ${res.subtotal?.toFixed(2)}
        </div>
        <span className={`badge badge-${statusColors[res.status]}`} style={{ marginBottom: 8, display: 'block' }}>
          {statusLabels[res.status]}
        </span>
        {type === 'checkin' && res.status !== 'checked_in' && (
          <button
            id={`btn-checkin-${res.id}`}
            className="btn btn-success btn-sm"
            onClick={() => doCheckin(res.id)}
            disabled={processing === res.id}
          >
            {processing === res.id ? '...' : '✓ Check-in'}
          </button>
        )}
        {type === 'checkout' && (
          <button
            id={`btn-checkout-${res.id}`}
            className="btn btn-sm"
            style={{ background: 'rgba(59,130,246,0.15)', color: 'var(--blue)', border: '1px solid rgba(59,130,246,0.3)' }}
            onClick={() => doCheckout(res.id)}
            disabled={processing === res.id}
          >
            {processing === res.id ? '...' : '✓ Check-out'}
          </button>
        )}
      </div>
    </div>
  )

  if (loading) return <div className="loading-spinner"><div className="spinner" /><span>Cargando movimientos...</span></div>

  const checkins = today.pending_checkins || []
  const checkouts = today.pending_checkouts || []

  return (
    <div className="page-body">
      {/* Stats del día */}
      <div className="grid grid-2" style={{ marginBottom: 24 }}>
        <div className="card stat-card">
          <div className="stat-icon green"><span className="material-icons">login</span></div>
          <div>
            <div className="stat-value">{checkins.length}</div>
            <div className="stat-label">Check-ins hoy</div>
          </div>
        </div>
        <div className="card stat-card">
          <div className="stat-icon blue"><span className="material-icons">logout</span></div>
          <div>
            <div className="stat-value">{checkouts.length}</div>
            <div className="stat-label">Check-outs hoy</div>
          </div>
        </div>
      </div>

      {/* Walk-in banner */}
      <div className="card" style={{ marginBottom: 24, background: 'rgba(240,165,0,0.06)', borderColor: 'rgba(240,165,0,0.25)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 28 }}>🚶</span>
          <div>
            <div style={{ fontWeight: 700, marginBottom: 2 }}>Walk-in (Sin Reserva)</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              ¿Llega un huésped sin reserva? Crea una reserva desde el módulo de Reservaciones y luego regresa aquí para hacer el check-in.
            </div>
          </div>
          <a href="/reservations" className="btn btn-primary btn-sm" style={{ marginLeft: 'auto', whiteSpace: 'nowrap' }}>
            Nueva Reserva →
          </a>
        </div>
      </div>

      <div className="grid grid-2" style={{ gap: 24 }}>
        {/* Check-ins */}
        <div>
          <div className="section-header">
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ color: 'var(--green)' }}>●</span> Llegadas de Hoy
            </h2>
            <span className="badge badge-green">{checkins.length}</span>
          </div>
          {checkins.length === 0 ? (
            <div className="card empty-state" style={{ padding: 32 }}>
              <span className="material-icons">check_circle</span>
              <p>Sin llegadas pendientes hoy</p>
            </div>
          ) : (
            checkins.map(r => <ReservationCard key={r.id} res={r} type="checkin" />)
          )}
        </div>

        {/* Check-outs */}
        <div>
          <div className="section-header">
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ color: 'var(--blue)' }}>●</span> Salidas de Hoy
            </h2>
            <span className="badge badge-blue">{checkouts.length}</span>
          </div>
          {checkouts.length === 0 ? (
            <div className="card empty-state" style={{ padding: 32 }}>
              <span className="material-icons">check_circle</span>
              <p>Sin salidas pendientes hoy</p>
            </div>
          ) : (
            checkouts.map(r => <ReservationCard key={r.id} res={r} type="checkout" />)
          )}
        </div>
      </div>
    </div>
  )
}
