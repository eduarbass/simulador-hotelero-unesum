import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import API from '../api/client'
import { useAuth } from '../contexts/AuthContext'

const statusColors = {
  available: 'green', occupied: 'red', reserved: 'blue',
  maintenance: 'orange', cleaning: 'purple'
}
const statusLabels = {
  available: 'Disponible', occupied: 'Ocupada', reserved: 'Reservada',
  maintenance: 'Mantenimiento', cleaning: 'Limpieza'
}
const typeLabels = {
  single: 'Individual', double: 'Doble', matrimonial: 'Matrimonial',
  suite: 'Suite', familiar: 'Familiar'
}

const defaultRoom = { number: '', type: 'double', floor: 1, capacity: 2, price_per_night: '', description: '', amenities: '' }

export default function Rooms() {
  const { isDocente } = useAuth()
  const navigate = useNavigate()
  const [rooms, setRooms] = useState([])
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null) // null | 'create' | 'edit' | 'status'
  const [selected, setSelected] = useState(null)
  const [form, setForm] = useState(defaultRoom)
  const [saving, setSaving] = useState(false)
  const [filterStatus, setFilterStatus] = useState('')

  const load = async () => {
    try {
      const [r, s] = await Promise.all([
        API.get('/rooms' + (filterStatus ? `?status=${filterStatus}` : '')),
        API.get('/rooms/stats')
      ])
      setRooms(r.data)
      setStats(s.data)
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [filterStatus])

  const openCreate = () => { setForm(defaultRoom); setModal('create') }
  const openEdit = (room) => {
    setSelected(room)
    setForm({ number: room.number, type: room.type, floor: room.floor, capacity: room.capacity, price_per_night: room.price_per_night, description: room.description || '', amenities: room.amenities || '' })
    setModal('edit')
  }
  const openStatus = (room) => { setSelected(room); setModal('status') }
  const closeModal = () => { setModal(null); setSelected(null) }

  const handleSave = async () => {
    setSaving(true)
    try {
      if (modal === 'create') {
        await API.post('/rooms', { ...form, price_per_night: parseFloat(form.price_per_night), floor: parseInt(form.floor), capacity: parseInt(form.capacity) })
      } else {
        await API.put(`/rooms/${selected.id}`, { ...form, price_per_night: parseFloat(form.price_per_night), floor: parseInt(form.floor), capacity: parseInt(form.capacity) })
      }
      closeModal(); load()
    } catch (e) {
      alert(e.response?.data?.detail || 'Error al guardar')
    } finally { setSaving(false) }
  }

  const handleStatusChange = async (newStatus) => {
    await API.patch(`/rooms/${selected.id}/status?status=${newStatus}`)
    closeModal(); load()
  }

  if (loading) return <div className="loading-spinner"><div className="spinner"/><span>Cargando habitaciones...</span></div>

  return (
    <div className="page-body">
      {/* Stats */}
      <div className="grid grid-4" style={{marginBottom: 24}}>
        {[
          {label: 'Total', value: stats.total, icon: 'hotel', color: 'gold'},
          {label: 'Disponibles', value: stats.available, icon: 'check_circle', color: 'green'},
          {label: 'Ocupadas', value: stats.occupied, icon: 'bed', color: 'red'},
          {label: 'Reservadas', value: stats.reserved, icon: 'event', color: 'blue'},
        ].map(s => (
          <div key={s.label} className="card stat-card">
            <div className={`stat-icon ${s.color}`}><span className="material-icons">{s.icon}</span></div>
            <div><div className="stat-value">{s.value ?? 0}</div><div className="stat-label">{s.label}</div></div>
          </div>
        ))}
      </div>

      {/* Occupancy bar */}
      {stats.total > 0 && (
        <div className="card" style={{marginBottom: 24}}>
          <div style={{display:'flex',justifyContent:'space-between',marginBottom:8}}>
            <span style={{fontSize:14,fontWeight:600}}>Tasa de Ocupación</span>
            <span style={{color:'var(--gold)',fontWeight:700}}>{stats.occupancy_rate}%</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{width:`${stats.occupancy_rate}%`}}/>
          </div>
        </div>
      )}

      {/* Legend + Filters */}
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16,flexWrap:'wrap',gap:12}}>
        <div className="legend">
          {Object.entries(statusLabels).map(([key, label]) => (
            <button key={key} className="legend-item" style={{background:'none',border:'none',cursor:'pointer',padding:0}}
              onClick={() => setFilterStatus(filterStatus===key ? '' : key)}>
              <div className={`legend-dot dot-${key}`} style={{outline: filterStatus===key ? '2px solid white' : 'none', outlineOffset: 2}}/>
              <span style={{color: filterStatus===key ? 'var(--text-primary)' : 'var(--text-secondary)'}}>{label}</span>
            </button>
          ))}
        </div>
        {isDocente && (
          <button id="btn-new-room" className="btn btn-primary" onClick={openCreate}>
            <span className="material-icons" style={{fontSize:18}}>add</span> Nueva Habitación
          </button>
        )}
      </div>

      {/* Room Grid */}
      <div className="room-grid">
        {rooms.map(room => (
          <div
            key={room.id}
            className={`room-card ${room.status}`}
            onClick={() => isDocente ? openStatus(room) : null}
            title={isDocente ? 'Clic para cambiar estado' : ''}
          >
            <div className="room-number">{room.number}</div>
            <div className="room-type">{typeLabels[room.type]}</div>
            <div className={`room-status-dot dot-${room.status}`}/>
            <span className={`badge badge-${statusColors[room.status]}`} style={{fontSize:10}}>
              {statusLabels[room.status]}
            </span>
            <div className="room-price">${room.price_per_night}/noche</div>
            <div style={{fontSize:10,color:'var(--text-muted)',marginTop:4}}>
              <span className="material-icons" style={{fontSize:12,verticalAlign:'middle'}}>people</span> {room.capacity}
            </div>
            {isDocente && (
              <button className="btn btn-secondary btn-sm" style={{marginTop:8,width:'100%',fontSize:11}}
                onClick={e => { e.stopPropagation(); openEdit(room) }}>
                Editar
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Create/Edit Modal */}
      {(modal === 'create' || modal === 'edit') && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{modal === 'create' ? 'Nueva Habitación' : `Editar Hab. ${selected?.number}`}</h2>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={closeModal}>
                <span className="material-icons" style={{fontSize:18}}>close</span>
              </button>
            </div>
            <div className="modal-body">
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">Número</label>
                  <input className="form-input" value={form.number} onChange={e=>setForm(f=>({...f,number:e.target.value}))} placeholder="ej. 101" disabled={modal==='edit'}/>
                </div>
                <div className="form-group">
                  <label className="form-label">Tipo</label>
                  <select className="form-input" value={form.type} onChange={e=>setForm(f=>({...f,type:e.target.value}))}>
                    {Object.entries(typeLabels).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Piso</label>
                  <input type="number" className="form-input" value={form.floor} onChange={e=>setForm(f=>({...f,floor:e.target.value}))} min="1"/>
                </div>
                <div className="form-group">
                  <label className="form-label">Capacidad</label>
                  <input type="number" className="form-input" value={form.capacity} onChange={e=>setForm(f=>({...f,capacity:e.target.value}))} min="1"/>
                </div>
                <div className="form-group">
                  <label className="form-label">Precio por noche ($)</label>
                  <input type="number" className="form-input" value={form.price_per_night} onChange={e=>setForm(f=>({...f,price_per_night:e.target.value}))} placeholder="0.00" step="0.01"/>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Comodidades</label>
                <input className="form-input" value={form.amenities} onChange={e=>setForm(f=>({...f,amenities:e.target.value}))} placeholder="WiFi, TV, AC, Jacuzzi..."/>
              </div>
              <div className="form-group">
                <label className="form-label">Descripción</label>
                <textarea className="form-input" value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} rows={2}/>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeModal}>Cancelar</button>
              <button id="btn-save-room" className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Status Modal */}
      {modal === 'status' && selected && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" style={{maxWidth:360}} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Hab. {selected.number} — Cambiar Estado</h2>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={closeModal}>
                <span className="material-icons" style={{fontSize:18}}>close</span>
              </button>
            </div>
            <div className="modal-body">
              <div style={{display:'grid',gap:8}}>
                {Object.entries(statusLabels).map(([key, label]) => (
                  <button key={key} className={`btn ${selected.status === key ? 'btn-primary' : 'btn-secondary'}`}
                    style={{justifyContent:'flex-start',gap:10}}
                    onClick={() => handleStatusChange(key)}>
                    <div className={`legend-dot dot-${key}`}/>
                    {label}
                    {selected.status === key && <span className="material-icons" style={{marginLeft:'auto',fontSize:16}}>check</span>}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
