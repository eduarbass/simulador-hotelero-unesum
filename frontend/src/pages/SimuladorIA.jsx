import { useState, useRef, useEffect } from 'react'
import API from '../api/client'
import toast from 'react-hot-toast'

export default function SimuladorIA() {
  const [scenario, setScenario] = useState('queja_ac')
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const endRef = useRef(null)

  const scenarios = [
    { id: 'queja_ac', label: 'Queja: Aire Acondicionado', desc: 'Un huésped molesto de la habitación 103 se queja del calor.' },
    { id: 'overbooking', label: 'Overbooking', desc: 'Un turista llega y no hay habitaciones a pesar de tener reserva.' },
    { id: 'walk_in', label: 'Walk-in (Sin reserva)', desc: 'Alguien llega de imprevisto buscando precios y disponibilidad.' },
    { id: 'english_checkin', label: 'English: Check-in', desc: 'A guest arriving asks about wifi and breakfast in English.' },
    { id: 'english_complaint', label: 'English: Dirty Room', desc: 'An angry British guest complains about room cleaning in English.' }
  ]

  const currentDesc = scenarios.find(s => s.id === scenario)?.desc

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleStart = () => {
    setMessages([{ role: 'ai', content: 'Iniciando simulación...' }])
    setTimeout(() => {
      let firstMessage = 'Hola, necesito ayuda.'
      if(scenario === 'queja_ac') firstMessage = '¡Buenas tardes! Estoy en la habitación 103 y es un horno. El aire acondicionado no sirve para nada, llevo media hora intentando prenderlo. ¡Necesito una solución ya!'
      if(scenario === 'overbooking') firstMessage = 'Buenas tardes, tengo una reserva a nombre de Smith. Vengo de un vuelo de 12 horas, por favor deme mis llaves.'
      if(scenario === 'walk_in') firstMessage = 'Hola buenas, disculpe, ¿tienen habitaciones disponibles para esta noche? Somos mi esposa y yo.'
      if(scenario === 'english_checkin') firstMessage = 'Hello, good afternoon! I have a reservation under the name "Johnson". Could you help me with the check-in? Also, I need the wifi password.'
      if(scenario === 'english_complaint') firstMessage = 'Excuse me, this is absolutely unacceptable! I just got back to my room and it hasn\'t been cleaned at all. What kind of hotel is this?'
      setMessages([{ role: 'ai', content: firstMessage }])
    }, 1000)
  }

  const handleSend = async (e) => {
    e.preventDefault()
    if (!input.trim() || loading) return
    const userMsg = input.trim()
    setInput('')
    
    const newHistory = [...messages, { role: 'user', content: userMsg }]
    setMessages(newHistory)
    setLoading(true)

    try {
      const { data } = await API.post('/ai/chat', {
        message: userMsg,
        scenario: scenario,
        history: messages
      })
      setMessages([...newHistory, { role: 'ai', content: data.reply }])
    } catch (err) {
      toast.error('Error de conexión con la IA')
      setMessages(newHistory) // rollback o mantener
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-body" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 80px)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 800 }}>🤖 Simulador de Casos (IA)</h2>
          <p style={{ color: 'var(--text-muted)' }}>Práctica de atención al cliente con Inteligencia Artificial</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <select className="form-input" value={scenario} onChange={e => {setScenario(e.target.value); setMessages([])}}>
            {scenarios.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
          <button className="btn btn-primary" onClick={handleStart} style={{ whiteSpace: 'nowrap' }}>
            ▶ Iniciar Caso
          </button>
        </div>
      </div>

      <div style={{ background: 'rgba(59,130,246,0.1)', padding: 12, borderRadius: 8, marginBottom: 16, borderLeft: '3px solid var(--blue)' }}>
        <strong style={{fontSize: 13}}>Contexto del Escenario:</strong> <span style={{fontSize: 13, color: 'var(--text-secondary)'}}>{currentDesc}</span>
      </div>

      <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {messages.length === 0 ? (
            <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-muted)' }}>
              <span className="material-icons" style={{ fontSize: 48, opacity: 0.2, marginBottom: 12 }}>smart_toy</span>
              <p>Selecciona un escenario y presiona "Iniciar Caso"</p>
            </div>
          ) : messages.map((m, i) => (
            <div key={i} style={{
              alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
              background: m.role === 'user' ? 'var(--gold)' : 'var(--surface-hover)',
              color: m.role === 'user' ? '#000' : 'var(--text-primary)',
              padding: '12px 16px',
              borderRadius: m.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
              maxWidth: '75%',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              fontWeight: 500,
              lineHeight: 1.5
            }}>
              {m.content}
            </div>
          ))}
          {loading && (
            <div style={{ alignSelf: 'flex-start', color: 'var(--text-muted)', fontSize: 13, padding: '8px 16px' }}>
              El huésped está escribiendo...
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form onSubmit={handleSend} style={{ padding: 16, borderTop: '1px solid var(--border)', display: 'flex', gap: 12 }}>
          <input
            className="form-input"
            style={{ flex: 1 }}
            placeholder="Escribe tu respuesta como recepcionista..."
            value={input}
            onChange={e => setInput(e.target.value)}
            disabled={messages.length === 0 || loading}
          />
          <button type="submit" className="btn btn-primary" disabled={!input.trim() || loading}>
            Enviar
          </button>
        </form>
      </div>
    </div>
  )
}
