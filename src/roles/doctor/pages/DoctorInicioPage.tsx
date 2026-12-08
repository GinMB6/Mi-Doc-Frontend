import { useHoraActual } from '../../../ui/useHoraActual'
import { useEffect, useState } from 'react'
import {
  ArrowRight, CalendarCheck, CalendarDays,
  CheckCircle2, Clock3, UserRound,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import DoctorLayout from '../components/DoctorLayout'
import { obtenerSesion } from '../../../services/api'
import { fechaActualLima } from '../../../services/clienteService'
import {
  doctorService, obtenerInicioCita, formatearHoraDoctor,
} from '../../../services/doctorService'
import type { CitaDoctor } from '../../../services/doctorService'

import '../styles/DoctorPages.css'

function DoctorInicioPage() {
  const horaActual = useHoraActual()
  const navigate = useNavigate()

  const [citas, setCitas] = useState<CitaDoctor[]>([])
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

    doctorService.consultarAgenda(hoy)
      .then(respuesta => {
        if (vigente) setCitas(respuesta.citas)
      })
      .catch(e => {
        if (vigente) {
          setError(
            e instanceof Error
              ? e.message
              : 'No se pudo cargar la agenda médica.'
          )
        }
      })
      .finally(() => {
        if (vigente) setCargando(false)
      })

    return () => { vigente = false }
  }, [hoy, revision])

  const atendidas = citas.filter(c => c.estado === 'ATENDIDA')

  const proximaCita = citas
    .filter(c =>
      c.estado === 'AGENDADA' &&
      obtenerInicioCita(c).getTime() > horaActual
    )
    .sort((a, b) =>
      obtenerInicioCita(a).getTime() -
      obtenerInicioCita(b).getTime()
    )[0]

  const indicadores = [
    {
      titulo: 'Citas de hoy',
      valor: citas.length,
      icono: CalendarCheck,
    },
    {
      titulo: 'Próxima cita',
      valor: proximaCita
        ? formatearHoraDoctor(proximaCita.hora)
        : 'Sin citas',
      icono: Clock3,
    },
    {
      titulo: 'Atendidas hoy',
      valor: atendidas.length,
      icono: CheckCircle2,
    },
  ]

  const accesos = [
    {
      titulo: 'Ver mi agenda',
      descripcion: 'Revisa tus citas asignadas por día',
      ruta: '/doctor/agenda',
      icono: CalendarDays,
    },
    {
      titulo: 'Mis citas',
      descripcion: 'Consulta próximas e historial',
      ruta: '/doctor/citas',
      icono: CalendarCheck,
    },
  ]

  return (
    <DoctorLayout>
      <div className="doctor-page">

        <section className="doctor-heading">
          <div>
            <span>Portal médico</span>
            <h1>{nombre ? `¡Hola, ${nombre}!` : 'Bienvenido a MiDoc'}</h1>
            <p>
              Aquí tienes un resumen de tus atenciones
              programadas para hoy.
            </p>
          </div>

          <div className="doctor-date">
            <CalendarDays size={18} />
            {fechaVisible}
          </div>
        </section>

        {error && (
          <section className="doctor-section-card" role="alert">
            <p>{error}</p>

            <button
              type="button"
              className="doctor-view-button"
              onClick={() => recargar()}
            >
              Intentar nuevamente
            </button>
          </section>
        )}

        <section className="doctor-summary-grid" aria-busy={cargando}>
          {indicadores.map(indicador => {
            const Icono = indicador.icono

            return (
              <article className="doctor-summary-card" key={indicador.titulo}>
                <div className="doctor-summary-icon">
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

        <section className="doctor-section-card">
          <div className="doctor-section-heading">
            <div>
              <span>Siguiente atención</span>
              <h2>Tu próxima cita</h2>
            </div>

            <Clock3 size={21} />
          </div>

          <div className="doctor-next-appointment">
            <div className="doctor-patient-avatar">
              <UserRound size={23} />
            </div>

            <div className="doctor-next-patient">
              {cargando ? (
                <strong>Consultando agenda...</strong>
              ) : error ? (
                <strong>Información no disponible</strong>
              ) : proximaCita ? (
                <>
                  <span>{formatearHoraDoctor(proximaCita.hora)}</span>
                  <strong>{proximaCita.paciente}</strong>
                  <p>
                    {proximaCita.especialidad} · {proximaCita.sede}
                  </p>
                </>
              ) : (
                <>
                  <strong>No tienes más citas próximas para hoy</strong>
                  <p>Revisa tu agenda para consultar otras fechas.</p>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('/doctor/citas')}
            >
              Ver citas
              <ArrowRight size={15} />
            </button>
          </div>
        </section>

        <section className="doctor-section-card">
          <div className="doctor-section-heading">
            <div>
              <span>Navegación</span>
              <h2>Accesos rápidos</h2>
            </div>
          </div>

          <div className="doctor-quick-grid">
            {accesos.map(acceso => {
              const Icono = acceso.icono

              return (
                <button
                  type="button"
                  key={acceso.ruta}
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
    </DoctorLayout>
  )
}

export default DoctorInicioPage