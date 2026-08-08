import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', password: '' })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.username || !form.password) {
      toast.error('Completa todos los campos')
      return
    }
    setLoading(true)
    try {
      await login(form.username, form.password)
      toast.success('¡Bienvenido!')
      navigate('/')
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Usuario o contraseña incorrectos')
    } finally {
      setLoading(false)
    }
  }

  const demoLogin = async (username, password) => {
    setForm({ username, password })
    setLoading(true)
    try {
      await login(username, password)
      toast.success(`Sesión iniciada como ${username}`)
      navigate('/')
    } catch {
      toast.error('Error al iniciar sesión de demostración')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <div className="login-logo-icon">🏨</div>
          <h1>HotelSim</h1>
          <p>Simulador Hotelero · UNESUM Jipijapa</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Usuario</label>
            <input
              id="username"
              type="text"
              className="form-input"
              placeholder="Ingresa tu usuario"
              value={form.username}
              onChange={e => setForm(f => ({...f, username: e.target.value}))}
              autoComplete="username"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Contraseña</label>
            <input
              id="password"
              type="password"
              className="form-input"
              placeholder="Ingresa tu contraseña"
              value={form.password}
              onChange={e => setForm(f => ({...f, password: e.target.value}))}
              autoComplete="current-password"
            />
          </div>

          <button
            id="btn-login"
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{width:'100%', justifyContent:'center', marginTop:'8px', padding:'12px'}}
          >
            {loading ? <><div className="spinner" style={{width:16,height:16,borderWidth:2}}/> Ingresando...</> : 'Ingresar al Sistema'}
          </button>
        </form>

        <div style={{marginTop: 24, padding: '16px', background: 'rgba(255,255,255,0.04)', borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)'}}>
          <p style={{fontSize: 11, color: 'var(--text-muted)', marginBottom: 10, textAlign: 'center', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.8px'}}>
            Accesos de Demostración
          </p>
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6}}>
            {[
              {label: '🔑 Admin', u: 'admin', p: 'Admin2026!'},
              {label: '📚 Docente', u: 'docente', p: 'Docente2026!'},
              {label: '🎓 Estudiante', u: 'estudiante01', p: 'Est2026!'},
            ].map(d => (
              <button
                key={d.u}
                onClick={() => demoLogin(d.u, d.p)}
                disabled={loading}
                className="btn btn-secondary btn-sm"
                style={{fontSize: 11, justifyContent: 'center'}}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
