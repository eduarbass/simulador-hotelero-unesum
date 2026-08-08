import { useState, useEffect } from 'react'
import API from '../api/client'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import toast from 'react-hot-toast'

const statusColors = { pending:'orange', confirmed:'blue', checked_in:'green', checked_out:'gray', cancelled:'red', no_show:'red' }
const statusLabels = { pending:'Pendiente', confirmed:'Confirmada', checked_in:'Check-in', checked_out:'Check-out', cancelled:'Cancelada', no_show:'No Show' }

const defaultGuest = { first_name:'', last_name:'', document_type:'cedula', document_number:'', nationality:'Ecuatoriana', email:'', phone:'' }
const defaultForm = { room_id:'', check_in_date:'', check_out_date:'', adults:1, children:0, notes:'', guest: defaultGuest }

export default function Reservations() {
  const [reservations, setReservations] = useState([])
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [selected, setSelected] = useState(null)
  const [form, setForm] = useState(defaultForm)
  const [saving, setSaving] = useState(false)
  const [filterStatus, setFilterStatus] = useState('')

  const load = async () => {
    try {
      const [r, ro] = await Promise.all([
        API.get('/reservations' + (filterStatus ? `?status=${filterStatus}` : '')),
        API.get('/rooms?status=available')
      ])
      setReservations(r.data)
      setRooms(ro.data)
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [filterStatus])

  const openCreate = () => { setForm(defaultForm); setModal('create') }
  const openView = (r) => { setSelected(r); setModal('view') }
  const closeModal = () => { setModal(null); setSelected(null) }

  const setF = (key, val) => setForm(f => ({...f, [key]: val}))
  const setG = (key, val) => setForm(f => ({...f, guest: {...f.guest, [key]: val}}))

  const handleCreate = async () => {
    if (!form.room_id || !form.check_in_date || !form.check_out_date) {
      toast.error('Completa habitación y fechas'); return
    }
    setSaving(true)
    try {
      await API.post('/reservations', {
        ...form,
        room_id: parseInt(form.room_id),
        adults: parseInt(form.adults),
        children: parseInt(form.children),
      })
      toast.success('Reserva creada exitosamente')
      closeModal(); load()
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Error al crear reserva')
    } finally { setSaving(false) }
  }

  const handleCancel = async (id) => {
    if (!confirm('¿Cancelar esta reserva?')) return
    try {
      await API.delete(`/reservations/${id}?reason=Cancelada por usuario`)
      toast.success('Reserva cancelada')
      load()
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Error')
    }
  }

  const formatDate = (d) => {
    try { return format(new Date(d), 'dd MMM yyyy', { locale: es }) } catch { return d }
  }

  if (loading) return <div className="loading-spinner"><div className="spinner"/><span>Cargando reservaciones...</span></div>

  return (
    <div className="page-body">
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20}}>
        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          {[['','Todas'],['confirmed','Confirmadas'],['checked_in','En hotel'],['checked_out','Completadas'],['cancelled','Canceladas']].map(([val,label]) => (
            <button key={val} className={`btn btn-sm ${filterStatus===val ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilterStatus(val)}>
              {label}
            </button>
          ))}
        </div>
        <button id="btn-new-reservation" className="btn btn-primary" onClick={openCreate}>
          <span className="material-icons" style={{fontSize:18}}>add</span> Nueva Reserva
        </button>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>#</th><th>Huésped</th><th>Habitación</th><th>Check-in</th><th>Check-out</th>
              <th>Noches</th><th>Total</th><th>Estado</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {reservations.length === 0 ? (
              <tr><td colSpan={9} style={{textAlign:'center',padding:40,color:'var(--text-muted)'}}>
                No hay reservaciones
              </td></tr>
            ) : reservations.map(r => (
              <tr key={r.id}>
                <td><strong>#{r.id}</strong></td>
                <td>
                  <strong>{r.guest?.first_name} {r.guest?.last_name}</strong><br/>
                  <span style={{fontSize:11,color:'var(--text-muted)'}}>{r.guest?.document_number}</span>
                </td>
                <td>
                  <strong>{r.room?.number}</strong><br/>
                  <span style={{fontSize:11,color:'var(--text-muted)',textTransform:'capitalize'}}>{r.room?.type}</span>
                </td>
                <td>{formatDate(r.check_in_date)}</td>
                <td>{formatDate(r.check_out_date)}</td>
                <td style={{textAlign:'center'}}>{r.total_nights}</td>
                <td style={{color:'var(--gold)',fontWeight:700}}>${r.subtotal?.toFixed(2)}</td>
                <td><span className={`badge badge-${statusColors[r.status]}`}>{statusLabels[r.status]}</span></td>
                <td>
                  <div style={{display:'flex',gap:4}}>
                    <button className="btn btn-secondary btn-sm btn-icon" title="Ver detalle" onClick={() => openView(r)}>
                      <span className="material-icons" style={{fontSize:16}}>visibility</span>
                    </button>
                    {['pending','confirmed'].includes(r.status) && (
                      <button className="btn btn-danger btn-sm btn-icon" title="Cancelar" onClick={() => handleCancel(r.id)}>
                        <span className="material-icons" style={{fontSize:16}}>cancel</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create Modal */}
      {modal === 'create' && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal modal-lg" onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <h2>🛎️ Nueva Reservación</h2>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={closeModal}>
                <span className="material-icons" style={{fontSize:18}}>close</span>
              </button>
            </div>
            <div className="modal-body">
              <p style={{fontSize:12,color:'var(--text-muted)',marginBottom:16,background:'rgba(59,130,246,0.1)',padding:'8px 12px',borderRadius:6,borderLeft:'3px solid var(--blue)'}}>
                📝 Datos del Huésped
              </p>
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">Nombre</label>
                  <input className="form-input" value={form.guest.first_name} onChange={e=>setG('first_name',e.target.value)} placeholder="Nombre"/>
                </div>
                <div className="form-group">
                  <label className="form-label">Apellido</label>
                  <input className="form-input" value={form.guest.last_name} onChange={e=>setG('last_name',e.target.value)} placeholder="Apellido"/>
                </div>
                <div className="form-group">
                  <label className="form-label">Tipo documento</label>
                  <select className="form-input" value={form.guest.document_type} onChange={e=>setG('document_type',e.target.value)}>
                    <option value="cedula">Cédula</option>
                    <option value="pasaporte">Pasaporte</option>
                    <option value="ruc">RUC</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">N° Documento</label>
                  <input className="form-input" value={form.guest.document_number} onChange={e=>setG('document_number',e.target.value)} placeholder="Número"/>
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={form.guest.email} onChange={e=>setG('email',e.target.value)} placeholder="email@ejemplo.com"/>
                </div>
                <div className="form-group">
                  <label className="form-label">Teléfono</label>
                  <input className="form-input" value={form.guest.phone} onChange={e=>setG('phone',e.target.value)} placeholder="0987654321"/>
                </div>
              </div>

              <p style={{fontSize:12,color:'var(--text-muted)',margin:'8px 0 16px',background:'rgba(240,165,0,0.08)',padding:'8px 12px',borderRadius:6,borderLeft:'3px solid var(--gold)'}}>
                🏨 Datos de la Reserva
              </p>
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">Habitación</label>
                  <select className="form-input" value={form.room_id} onChange={e=>setF('room_id',e.target.value)}>
                    <option value="">— Seleccionar —</option>
                    {rooms.map(r => (
                      <option key={r.id} value={r.id}>#{r.number} — {r.type} (${r.price_per_night}/noche)</option>
                    ))}
                  </select>
                </div>
                <div/>
                <div className="form-group">
                  <label className="form-label">Fecha de entrada</label>
                  <input type="date" className="form-input" value={form.check_in_date} onChange={e=>setF('check_in_date',e.target.value)} min={new Date().toISOString().split('T')[0]}/>
                </div>
                <div className="form-group">
                  <label className="form-label">Fecha de salida</label>
                  <input type="date" className="form-input" value={form.check_out_date} onChange={e=>setF('check_out_date',e.target.value)} min={form.check_in_date}/>
                </div>
                <div className="form-group">
                  <label className="form-label">Adultos</label>
                  <input type="number" className="form-input" value={form.adults} onChange={e=>setF('adults',e.target.value)} min="1"/>
                </div>
                <div className="form-group">
                  <label className="form-label">Niños</label>
                  <input type="number" className="form-input" value={form.children} onChange={e=>setF('children',e.target.value)} min="0"/>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notas</label>
                <textarea className="form-input" value={form.notes} onChange={e=>setF('notes',e.target.value)} placeholder="Observaciones especiales..." rows={2}/>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeModal}>Cancelar</button>
              <button id="btn-save-reservation" className="btn btn-primary" onClick={handleCreate} disabled={saving}>
                {saving ? 'Guardando...' : '✓ Confirmar Reserva'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Modal */}
      {modal === 'view' && selected && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <h2>Reserva #{selected.id}</h2>
              <span className={`badge badge-${statusColors[selected.status]}`}>{statusLabels[selected.status]}</span>
            </div>
            <div className="modal-body">
              {[
                ['Huésped', `${selected.guest?.first_name} ${selected.guest?.last_name}`],
                ['Documento', selected.guest?.document_number],
                ['Habitación', `${selected.room?.number} (${selected.room?.type})`],
                ['Check-in', formatDate(selected.check_in_date)],
                ['Check-out', formatDate(selected.check_out_date)],
                ['Noches', selected.total_nights],
                ['Tarifa/noche', `$${selected.rate_per_night}`],
                ['Total', `$${selected.subtotal?.toFixed(2)}`],
                ['Adultos', selected.adults],
                ['Niños', selected.children],
              ].map(([label, value]) => (
                <div key={label} style={{display:'flex',justifyContent:'space-between',padding:'10px 0',borderBottom:'1px solid var(--border)'}}>
                  <span style={{color:'var(--text-muted)',fontSize:13}}>{label}</span>
                  <strong style={{fontSize:13}}>{value}</strong>
                </div>
              ))}
              {selected.notes && <p style={{marginTop:12,fontSize:13,color:'var(--text-secondary)'}}><em>{selected.notes}</em></p>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeModal}>Cerrar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
