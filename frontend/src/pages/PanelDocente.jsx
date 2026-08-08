import { useState, useEffect } from 'react'
import API from '../api/client'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

export default function PanelDocente() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [auditLogs, setAuditLogs] = useState([])
  const [loadingLogs, setLoadingLogs] = useState(false)

  const loadStudents = async () => {
    try {
      const { data } = await API.get('/docente/students')
      setStudents(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadStudents() }, [])

  const viewAudit = async (student) => {
    setSelectedStudent(student)
    setLoadingLogs(true)
    try {
      const { data } = await API.get(`/docente/students/${student.id}/audit`)
      setAuditLogs(data)
    } finally {
      setLoadingLogs(false)
    }
  }

  const exportCSV = () => {
    const headers = ['Estudiante', 'Usuario', 'Reservas Creadas', 'Facturas Emitidas', 'Simulaciones IA', 'Puntos XP']
    const csvContent = [
      headers.join(','),
      ...students.map(s => `"${s.full_name}","${s.username}",${s.reservations_created},${s.invoices_issued},${s.ai_interactions},${s.xp_points}`)
    ].join('\n')
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.setAttribute('download', 'Reporte_Desempeño_Simulador.csv')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const formatDate = (d) => {
    try { return format(new Date(d), "dd MMM yyyy, HH:mm", { locale: es }) } catch { return d }
  }

  if (loading) return <div className="loading-spinner"><div className="spinner"/><span>Cargando panel...</span></div>

  return (
    <div className="page-body">
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20, flexWrap:'wrap', gap:16}}>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 800 }}>Panel Docente / Calificaciones</h2>
          <p style={{ color: 'var(--text-muted)' }}>Progreso y evaluación de estudiantes en el simulador</p>
        </div>
        <button className="btn btn-primary" onClick={exportCSV}>
          <span className="material-icons" style={{fontSize:18}}>download</span> Exportar a CSV
        </button>
      </div>

      <div className="grid grid-2 panel-docente-grid" style={{ gap: 24, alignItems: 'start' }}>
        
        {/* Lista de Estudiantes */}
        <div className="card">
          <h3 style={{marginBottom: 16, fontSize: 16}}>Desempeño Global</h3>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Estudiante</th>
                  <th style={{textAlign:'center'}}>Reservas<br/><span style={{fontSize:11,fontWeight:'normal'}}>Realizadas</span></th>
                  <th style={{textAlign:'center'}}>Facturas<br/><span style={{fontSize:11,fontWeight:'normal'}}>Emitidas</span></th>
                  <th style={{textAlign:'center'}}>IA<br/><span style={{fontSize:11,fontWeight:'normal'}}>Casos</span></th>
                  <th style={{textAlign:'center', color:'var(--gold)'}}>XP<br/><span style={{fontSize:11,fontWeight:'normal'}}>Puntos</span></th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {students.map(s => (
                  <tr key={s.id} style={{ background: selectedStudent?.id === s.id ? 'rgba(59,130,246,0.1)' : 'transparent' }}>
                    <td>
                      <strong>{s.full_name}</strong><br/>
                      <span style={{fontSize:12, color:'var(--text-muted)'}}>@{s.username}</span>
                    </td>
                    <td style={{textAlign:'center', fontWeight: 600}}>{s.reservations_created}</td>
                    <td style={{textAlign:'center', fontWeight: 600}}>{s.invoices_issued}</td>
                    <td style={{textAlign:'center', fontWeight: 600, color: 'var(--blue)'}}>{s.ai_interactions}</td>
                    <td style={{textAlign:'center', fontWeight: 800, color: 'var(--gold)'}}>{s.xp_points}</td>
                    <td>
                      <button className="btn btn-sm btn-secondary" onClick={() => viewAudit(s)}>
                        Auditoría
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Auditoria / Historial (Sidebar Derecho) */}
        <div className="card" style={{ background: 'var(--surface-hover)', borderColor: 'var(--border)' }}>
          {selectedStudent ? (
            <>
              <h3 style={{marginBottom: 8, fontSize: 16}}>Historial de Actividad</h3>
              <p style={{fontSize:13, color:'var(--text-muted)', marginBottom:16}}>Estudiante: <strong>{selectedStudent.full_name}</strong></p>
              
              {loadingLogs ? (
                <div style={{padding: 40, textAlign:'center', color:'var(--text-muted)'}}>Cargando historial...</div>
              ) : auditLogs.length === 0 ? (
                <div style={{padding: 40, textAlign:'center', color:'var(--text-muted)'}}>Sin actividad reciente registrada</div>
              ) : (
                <div style={{display:'flex', flexDirection:'column', gap: 12, maxHeight: '600px', overflowY:'auto', paddingRight: 8}}>
                  {auditLogs.map(log => (
                    <div key={log.id} style={{
                      background:'var(--surface)', padding:12, borderRadius:8, 
                      borderLeft: log.action === 'CHAT_IA' ? '3px solid var(--blue)' : '3px solid var(--gold)'
                    }}>
                      <div style={{display:'flex', justifyContent:'space-between', marginBottom: 4}}>
                        <span style={{fontSize:12, fontWeight:700, color: log.action==='CHAT_IA' ? 'var(--blue)' : 'var(--text-primary)'}}>
                          {log.action}
                        </span>
                        <span style={{fontSize:11, color:'var(--text-muted)'}}>{formatDate(log.created_at)}</span>
                      </div>
                      {log.details && (
                        <div style={{fontSize:12, color:'var(--text-secondary)', lineHeight: 1.4, background: 'rgba(255,255,255,0.03)', padding:8, borderRadius:4, marginTop:8}}>
                          {log.details}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div style={{padding: 60, textAlign:'center', color:'var(--text-muted)'}}>
              <span className="material-icons" style={{fontSize: 48, opacity: 0.2, marginBottom:16}}>analytics</span>
              <p>Selecciona un estudiante para ver su registro de auditoría</p>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
