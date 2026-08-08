import { useState, useEffect } from 'react'
import API from '../api/client'
import toast from 'react-hot-toast'

const categoryLabels = { room: 'Habitación', food: 'Alimentos', service: 'Servicios', other: 'Otros' }
const categoryIcons = { room: 'bed', food: 'restaurant', service: 'room_service', other: 'more_horiz' }

export default function Billing() {
  const [reservations, setReservations] = useState([])
  const [selected, setSelected] = useState(null)
  const [items, setItems] = useState([])
  const [invoice, setInvoice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadingItems, setLoadingItems] = useState(false)
  const [showAddCharge, setShowAddCharge] = useState(false)
  const [charge, setCharge] = useState({ description: '', quantity: 1, unit_price: '', category: 'service' })
  const [saving, setSaving] = useState(false)

  const loadReservations = async () => {
    try {
      const { data } = await API.get('/reservations?status=checked_in')
      setReservations(data)
    } finally { setLoading(false) }
  }

  const loadBilling = async (resId) => {
    setLoadingItems(true)
    setInvoice(null)
    try {
      const [itemsRes] = await Promise.all([API.get(`/billing/${resId}/items`)])
      setItems(itemsRes.data)
      try {
        const inv = await API.get(`/billing/${resId}/invoice`)
        setInvoice(inv.data)
      } catch { /* no invoice yet */ }
    } finally { setLoadingItems(false) }
  }

  useEffect(() => { loadReservations() }, [])

  useEffect(() => {
    if (selected) loadBilling(selected.id)
  }, [selected])

  const handleAddCharge = async () => {
    if (!charge.description || !charge.unit_price) { toast.error('Completa descripción y precio'); return }
    setSaving(true)
    try {
      await API.post(`/billing/${selected.id}/items`, {
        ...charge,
        quantity: parseInt(charge.quantity),
        unit_price: parseFloat(charge.unit_price),
      })
      toast.success('Cargo agregado')
      setCharge({ description: '', quantity: 1, unit_price: '', category: 'service' })
      setShowAddCharge(false)
      loadBilling(selected.id)
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Error')
    } finally { setSaving(false) }
  }

  const handleGenerateInvoice = async () => {
    setSaving(true)
    try {
      const { data } = await API.post(`/billing/${selected.id}/invoice`)
      setInvoice(data)
      toast.success('Factura generada exitosamente')
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Error al generar factura')
    } finally { setSaving(false) }
  }

  const handleDeleteItem = async (itemId) => {
    if (!confirm('¿Eliminar este cargo?')) return
    try {
      await API.delete(`/billing/${selected.id}/items/${itemId}`)
      toast.success('Cargo eliminado')
      loadBilling(selected.id)
    } catch (e) { toast.error('Error') }
  }

  const subtotal = items.reduce((acc, i) => acc + i.amount, 0)

  if (loading) return <div className="loading-spinner"><div className="spinner" /><span>Cargando...</span></div>

  return (
    <div className="page-body">
      <div className="grid grid-2" style={{ gap: 24, alignItems: 'flex-start' }}>
        {/* Left: Lista de reservas activas */}
        <div>
          <h2 className="section-title" style={{ marginBottom: 16 }}>
            Reservas Activas (Check-in)
          </h2>
          {reservations.length === 0 ? (
            <div className="card empty-state">
              <span className="material-icons">hotel</span>
              <p>No hay reservas con check-in activo</p>
              <p style={{ fontSize: 12, marginTop: 4 }}>Realiza un check-in desde el módulo anterior</p>
            </div>
          ) : (
            reservations.map(r => (
              <div
                key={r.id}
                className="card"
                style={{
                  marginBottom: 10, cursor: 'pointer',
                  borderColor: selected?.id === r.id ? 'var(--gold)' : 'var(--border)',
                  background: selected?.id === r.id ? 'rgba(240,165,0,0.06)' : 'var(--bg-card)'
                }}
                onClick={() => setSelected(r)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>
                      {r.guest?.first_name} {r.guest?.last_name}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                      Hab. {r.room?.number} · {r.total_nights} noches
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ color: 'var(--gold)', fontWeight: 700 }}>${r.subtotal?.toFixed(2)}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Reserva #{r.id}</div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Right: Facturación */}
        <div>
          {!selected ? (
            <div className="card empty-state" style={{ padding: 48 }}>
              <span className="material-icons" style={{ fontSize: 56 }}>receipt_long</span>
              <p style={{ marginTop: 12, fontWeight: 600 }}>Selecciona una reserva</p>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>
                Haz clic en una reserva de la izquierda para gestionar su facturación
              </p>
            </div>
          ) : (
            <>
              <div className="card" style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <div>
                    <h3 style={{ fontWeight: 700 }}>
                      {selected.guest?.first_name} {selected.guest?.last_name}
                    </h3>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      Hab. {selected.room?.number} · Reserva #{selected.id}
                    </p>
                  </div>
                  {!invoice && (
                    <button
                      id="btn-add-charge"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setShowAddCharge(!showAddCharge)}
                    >
                      <span className="material-icons" style={{ fontSize: 16 }}>add</span>
                      Agregar Cargo
                    </button>
                  )}
                </div>

                {showAddCharge && (
                  <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: 16, marginBottom: 16, border: '1px solid var(--border)' }}>
                    <div className="grid grid-2" style={{ gap: 10 }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Descripción</label>
                        <input className="form-input" value={charge.description}
                          onChange={e => setCharge(c => ({ ...c, description: e.target.value }))} placeholder="ej. Desayuno" />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Categoría</label>
                        <select className="form-input" value={charge.category}
                          onChange={e => setCharge(c => ({ ...c, category: e.target.value }))}>
                          {Object.entries(categoryLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Cantidad</label>
                        <input type="number" className="form-input" value={charge.quantity} min="1"
                          onChange={e => setCharge(c => ({ ...c, quantity: e.target.value }))} />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Precio unitario ($)</label>
                        <input type="number" className="form-input" value={charge.unit_price} step="0.01" placeholder="0.00"
                          onChange={e => setCharge(c => ({ ...c, unit_price: e.target.value }))} />
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 10 }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => setShowAddCharge(false)}>Cancelar</button>
                      <button id="btn-save-charge" className="btn btn-primary btn-sm" onClick={handleAddCharge} disabled={saving}>
                        {saving ? '...' : 'Agregar'}
                      </button>
                    </div>
                  </div>
                )}

                {loadingItems ? (
                  <div className="loading-spinner" style={{ padding: 20 }}><div className="spinner" /></div>
                ) : (
                  <>
                    <table style={{ width: '100%', fontSize: 13 }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border)' }}>
                          <th style={{ textAlign: 'left', padding: '8px 0', color: 'var(--text-muted)', fontWeight: 600, fontSize: 11, textTransform: 'uppercase' }}>Concepto</th>
                          <th style={{ textAlign: 'center', padding: '8px 0', color: 'var(--text-muted)', fontWeight: 600, fontSize: 11, textTransform: 'uppercase' }}>Cant.</th>
                          <th style={{ textAlign: 'right', padding: '8px 0', color: 'var(--text-muted)', fontWeight: 600, fontSize: 11, textTransform: 'uppercase' }}>Total</th>
                          {!invoice && <th style={{ width: 32 }} />}
                        </tr>
                      </thead>
                      <tbody>
                        {items.map(item => (
                          <tr key={item.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                            <td style={{ padding: '10px 0' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span className="material-icons" style={{ fontSize: 16, color: 'var(--text-muted)' }}>
                                  {categoryIcons[item.category]}
                                </span>
                                <div>
                                  <div style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{item.description}</div>
                                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>${item.unit_price} c/u</div>
                                </div>
                              </div>
                            </td>
                            <td style={{ textAlign: 'center', padding: '10px 0' }}>{item.quantity}</td>
                            <td style={{ textAlign: 'right', padding: '10px 0', fontWeight: 700, color: 'var(--text-primary)' }}>
                              ${item.amount.toFixed(2)}
                            </td>
                            {!invoice && (
                              <td>
                                <button className="btn btn-icon" style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                                  onClick={() => handleDeleteItem(item.id)} title="Eliminar cargo">
                                  <span className="material-icons" style={{ fontSize: 16 }}>delete</span>
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {/* Totals */}
                    <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                      {[
                        ['Subtotal', `$${subtotal.toFixed(2)}`],
                        ['IVA (12%)', `$${(subtotal * 0.12).toFixed(2)}`],
                      ].map(([label, value]) => (
                        <div key={label} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
                          <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                          <span>{value}</span>
                        </div>
                      ))}
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 18, marginTop: 8, color: 'var(--gold)' }}>
                        <span>TOTAL</span>
                        <span>${(subtotal * 1.12).toFixed(2)}</span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Invoice section */}
              {!invoice ? (
                <button id="btn-generate-invoice" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}
                  onClick={handleGenerateInvoice} disabled={saving || items.length === 0}>
                  <span className="material-icons" style={{ fontSize: 18 }}>receipt</span>
                  {saving ? 'Generando...' : 'Generar Factura'}
                </button>
              ) : (
                <div className="card" style={{ background: 'rgba(16,185,129,0.06)', borderColor: 'rgba(16,185,129,0.3)', textAlign: 'center', padding: 20 }}>
                  <span className="material-icons" style={{ fontSize: 40, color: 'var(--green)', display: 'block', marginBottom: 8 }}>task_alt</span>
                  <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>Factura Emitida</div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 8 }}>{invoice.invoice_number}</div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--gold)' }}>${invoice.total?.toFixed(2)}</div>
                  <div style={{ marginTop: 8 }}>
                    <span className="badge badge-green">Pagada</span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
