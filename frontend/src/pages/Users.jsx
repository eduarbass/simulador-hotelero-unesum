import { useState, useEffect } from 'react'
import API from '../api/client'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'

const roleLabels = { admin: 'Administrador', docente: 'Docente', estudiante: 'Estudiante' }
const roleColors = { admin: 'gold', docente: 'blue', estudiante: 'teal' }

const defaultForm = { username: '', email: '', full_name: '', role: 'estudiante', password: '' }

export default function Users() {
  const { user: currentUser, isAdmin } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [selected, setSelected] = useState(null)
  const [form, setForm] = useState(defaultForm)
  const [saving, setSaving] = useState(false)

  const load = async () => {
    try {
      const { data } = await API.get('/users')
      setUsers(data)
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const openCreate = () => { setForm(defaultForm); setModal('create') }
  const openEdit = (u) => {
    setSelected(u)
    setForm({ username: u.username, email: u.email, full_name: u.full_name, role: u.role, password: '' })
    setModal('edit')
  }
  const closeModal = () => { setModal(null); setSelected(null) }

  const handleSave = async () => {
    if (!form.username || !form.email || !form.full_name) {
      toast.error('Completa los campos obligatorios'); return
    }
    if (modal === 'create' && !form.password) {
      toast.error('La contraseña es obligatoria'); return
    }
    setSaving(true)
    try {
      const payload = { ...form }
      if (!payload.password) delete payload.password
      if (modal === 'create') {
        await API.post('/users', payload)
        toast.success('Usuario creado exitosamente')
      } else {
        await API.put(`/users/${selected.id}`, payload)
        toast.success('Usuario actualizado')
      }
      closeModal(); load()
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Error al guardar')
    } finally { setSaving(false) }
  }

  const handleToggleActive = async (u) => {
    try {
      await API.put(`/users/${u.id}`, { is_active: !u.is_active })
      toast.success(u.is_active ? 'Usuario desactivado' : 'Usuario activado')
      load()
    } catch (e) { toast.error('Error') }
  }

  const handleDelete = async (u) => {
    if (!confirm(`¿Eliminar el usuario "${u.username}"? Esta acción no se puede deshacer.`)) return
    try {
      await API.delete(`/users/${u.id}`)
      toast.success('Usuario eliminado')
      load()
    } catch (e) { toast.error(e.response?.data?.detail || 'Error') }
  }

  if (loading) return <div className="loading-spinner"><div className="spinner" /><span>Cargando usuarios...</span></div>

  return (
    <div className="page-body">
      {/* Stats */}
      <div className="grid grid-3" style={{ marginBottom: 24 }}>
        {Object.entries(roleLabels).map(([role, label]) => (
          <div key={role} className="card stat-card">
            <div className={`stat-icon ${roleColors[role]}`}>
              <span className="material-icons">
                {role === 'admin' ? 'admin_panel_settings' : role === 'docente' ? 'school' : 'person'}
              </span>
            </div>
            <div>
              <div className="stat-value">{users.filter(u => u.role === role).length}</div>
              <div className="stat-label">{label}{users.filter(u => u.role === role).length !== 1 ? 's' : ''}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="section-header" style={{ marginBottom: 16 }}>
        <h2 className="section-title">Gestión de Usuarios</h2>
        <button id="btn-new-user" className="btn btn-primary" onClick={openCreate}>
          <span className="material-icons" style={{ fontSize: 18 }}>person_add</span>
          Nuevo Usuario
        </button>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Usuario</th><th>Nombre completo</th><th>Email</th>
              <th>Rol</th><th>Estado</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
                      background: 'linear-gradient(135deg, var(--teal), var(--blue))',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 700, fontSize: 13
                    }}>
                      {u.full_name?.split(' ').map(n => n[0]).slice(0, 2).join('')}
                    </div>
                    <strong>{u.username}</strong>
                  </div>
                </td>
                <td>{u.full_name}</td>
                <td style={{ color: 'var(--text-muted)' }}>{u.email}</td>
                <td><span className={`badge badge-${roleColors[u.role]}`}>{roleLabels[u.role]}</span></td>
                <td>
                  <span className={`badge ${u.is_active ? 'badge-green' : 'badge-red'}`}>
                    {u.is_active ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button className="btn btn-secondary btn-sm btn-icon" title="Editar" onClick={() => openEdit(u)}>
                      <span className="material-icons" style={{ fontSize: 16 }}>edit</span>
                    </button>
                    {u.id !== currentUser.id && (
                      <button
                        className={`btn btn-sm btn-icon ${u.is_active ? 'btn-danger' : 'btn-success'}`}
                        title={u.is_active ? 'Desactivar' : 'Activar'}
                        onClick={() => handleToggleActive(u)}
                      >
                        <span className="material-icons" style={{ fontSize: 16 }}>
                          {u.is_active ? 'block' : 'check_circle'}
                        </span>
                      </button>
                    )}
                    {isAdmin && u.id !== currentUser.id && (
                      <button className="btn btn-danger btn-sm btn-icon" title="Eliminar" onClick={() => handleDelete(u)}>
                        <span className="material-icons" style={{ fontSize: 16 }}>delete</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {(modal === 'create' || modal === 'edit') && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{modal === 'create' ? 'Nuevo Usuario' : `Editar: ${selected?.username}`}</h2>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={closeModal}>
                <span className="material-icons" style={{ fontSize: 18 }}>close</span>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Nombre completo *</label>
                <input className="form-input" value={form.full_name}
                  onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} placeholder="Nombre y apellido" />
              </div>
              <div className="grid grid-2">
                <div className="form-group">
                  <label className="form-label">Usuario *</label>
                  <input className="form-input" value={form.username}
                    onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                    placeholder="nombre.apellido" disabled={modal === 'edit'} />
                </div>
                <div className="form-group">
                  <label className="form-label">Rol *</label>
                  <select className="form-input" value={form.role}
                    onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                    {Object.entries(roleLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input type="email" className="form-input" value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="correo@ejemplo.com" />
              </div>
              <div className="form-group">
                <label className="form-label">Contraseña {modal === 'edit' ? '(dejar vacío para no cambiar)' : '*'}</label>
                <input type="password" className="form-input" value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  placeholder={modal === 'edit' ? 'Sin cambios' : 'Mínimo 6 caracteres'} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={closeModal}>Cancelar</button>
              <button id="btn-save-user" className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Guardando...' : 'Guardar Usuario'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
