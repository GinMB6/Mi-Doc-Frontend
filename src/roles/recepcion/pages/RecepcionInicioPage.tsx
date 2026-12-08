import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Search,
  Users,
} from 'lucide-react'

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import RecepcionLayout from '../components/RecepcionLayout'
import { recepcionService } from '../../../services/recepcionService'
import type { CitaRecepcion } from '../../../services/recepcionService'
import { fechaActualLima } from '../../../services/clienteService'
import { obtenerSesion } from '../../../services/api'

import '../styles/RecepcionPages.css'

function RecepcionInicioPage() {
  const navigate = useNavigate()

  const [dni, setDni] = useState('')
  const [citas, setCitas] = useState<CitaRecepcion[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)

  const usuario = obtenerSesion()?.usuario
  const nombre = usuario?.nombres.split(' ')[0]
  const hoy = fechaActualLima()

  const fechaVisible = new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  function recargar() {
    setCargando(true)
    setError('')
    setRevision(actual => actual + 1)
  }

  useEffect(() => {
    let vigente = true

    recepcionService.listarCitas(hoy)
      .then(datos => {
        if (vigente) setCitas(datos)
      })
      .catch(e => {
        if (vigente) {
          setError(
            e instanceof Error
              ? e.message
              : 'No se pudo cargar la agenda.'
          )
        }
      })
      .finally(() => {
        if (vigente) setCargando(false)
      })

    return () => { vigente = false }
  }, [hoy, revision])

  const buscarCliente = () => {
    if (!/^\d{8}$/.test(dni.trim())) return

    navigate(
      `/recepcion/clientes?dni=${encodeURIComponent(dni.trim())}`
    )
  }

  const agendadas = citas.filter(c => c.estado === 'AGENDADA')
  const atendidas = citas.filter(c => c.estado === 'ATENDIDA')

  const pendientesPago = agendadas.filter(
    c => c.consulta?.estado_pago === 'PENDIENTE'
  )

  const indicadores = [
    {
      titulo: 'Citas de hoy',
      valor: citas.length,
      icono: CalendarDays,
    },
    {
      titulo: 'Citas agendadas',
      valor: agendadas.length,
      icono: Clock3,
    },
    {
      titulo: 'Citas atendidas',
      valor: atendidas.length,
      icono: CheckCircle2,
    },
    {
      titulo: 'Citas con pago pendiente',
      valor: pendientesPago.length,
      icono: ClipboardList,
    },
  ]

  const accesos = [
    {
      titulo: 'Gestionar clientes',
      descripcion: 'Buscar y consultar información',
      ruta: '/recepcion/clientes',
      icono: Users,
    },
    {
      titulo: 'Ver consultas',
      descripcion: 'Registrar compras y revisar consultas',
      ruta: '/recepcion/consultas',
      icono: ClipboardList,
    },
    {
      titulo: 'Gestionar citas',
      descripcion: 'Consultar la agenda médica',
      ruta: '/recepcion/citas',
      icono: CalendarDays,
    },
    {
      titulo: 'Verificar pagos',
      descripcion: 'Consultar y confirmar pagos autorizados',
      ruta: '/recepcion/consultas',
      icono: CheckCircle2,
    },
  ]

  return (
    <RecepcionLayout>
      <div className="recepcion-page">

        <section className="recepcion-heading">
          <div>
            <span>Portal de recepción</span>

            <h1>
              {nombre ? `¡Hola, ${nombre}!` : 'Bienvenido a MiDoc'}
            </h1>

            <p>
              Gestiona clientes, consultas adquiridas y citas médicas
              desde un solo lugar.
            </p>
          </div>

          <div className="recepcion-date">
            <CalendarDays size={18} />
            {fechaVisible}
          </div>
        </section>

        <section className="recepcion-search-card">
          <div className="recepcion-search-copy">
            <div className="recepcion-search-icon">
              <Search size={22} />
            </div>

            <div>
              <span>Búsqueda rápida</span>
              <h2>Buscar cliente por DNI</h2>
              <p>
                Consulta rápidamente sus datos, consultas adquiridas,
                estado de pago y citas.
              </p>
            </div>
          </div>

          <form className="recepcion-dni-search" onSubmit={e => {
            e.preventDefault()
            buscarCliente()
          }}>
            <input
              type="text"
              inputMode="numeric"
              maxLength={8}
              placeholder="Ingresa los 8 dígitos del DNI"
              aria-label="DNI del cliente"
              value={dni}
              onChange={e =>
                setDni(e.target.value.replace(/\D/g, '').slice(0, 8))
              }
            />

            <button type="submit" disabled={dni.length !== 8}>
              <Search size={17} />
              Buscar
            </button>
          </form>
        </section>

        {error && (
          <section className="recepcion-section-card" role="alert">
            <p>{error}</p>

            <button
              type="button"
              className="recepcion-primary-small"
              onClick={() => recargar()}
            >
              Intentar nuevamente
            </button>
          </section>
        )}

        <section className="recepcion-summary-grid" aria-busy={cargando}>
          {indicadores.map(indicador => {
            const Icono = indicador.icono

            return (
              <article className="recepcion-summary-card" key={indicador.titulo}>
                <div className="recepcion-summary-icon">
                  <Icono size={20} />
                </div>

                <div>
                  <span>{indicador.titulo}</span>
                  <strong>
                    {cargando || error ? '—' : indicador.valor}
                  </strong>
                </div>
              </article>
            )
          })}
        </section>

        <section className="recepcion-section-card">
          <div className="recepcion-section-heading">
            <div>
              <span>Acciones frecuentes</span>
              <h2>Accesos rápidos</h2>
            </div>
          </div>

          <div className="recepcion-quick-grid">
            {accesos.map(acceso => {
              const Icono = acceso.icono

              return (
                <button
                  type="button"
                  key={acceso.titulo}
                  onClick={() => navigate(acceso.ruta)}
                >
                  <Icono size={22} />

                  <div>
                    <strong>{acceso.titulo}</strong>
                    <span>{acceso.descripcion}</span>
                  </div>

                  <ArrowRight size={17} />
                </button>
              )
            })}
          </div>
        </section>

      </div>
    </RecepcionLayout>
  )
}

export default RecepcionInicioPage