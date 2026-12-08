import { useEffect, useState } from 'react'
import {
  CalendarDays, ChevronLeft, ChevronRight,
  Clock3, MapPin, UserRound,
} from 'lucide-react'

import DoctorLayout from '../components/DoctorLayout'
import {
  doctorService, formatearHoraDoctor, ESTADOS_DOCTOR,
} from '../../../services/doctorService'
import type { CitaDoctor } from '../../../services/doctorService'
import { fechaActualLima } from '../../../services/clienteService'

import '../styles/DoctorPages.css'

const CLASE_ESTADO: Record<string, string> = {
  AGENDADA: 'pending',
  ATENDIDA: 'completed',
  CANCELADA: 'cancelled',
  NO_ASISTIO: 'absent',
}

function DoctorAgendaPage() {
  const [fecha, setFecha] = useState(fechaActualLima)
  const [citas, setCitas] = useState<CitaDoctor[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)

  function prepararCarga() {
    setCargando(true)
    setError('')
    setCitas([])
  }

  function recargar() {
    prepararCarga()
    setRevision(actual => actual + 1)
  }

  function cambiarFecha(nuevaFecha: string) {
    if (!nuevaFecha || nuevaFecha === fecha) return
    prepararCarga()
    setFecha(nuevaFecha)
  }

  useEffect(() => {
    let vigente = true

    doctorService.consultarAgenda(fecha)
      .then(respuesta => {
        if (vigente) setCitas(respuesta.citas)
      })
      .catch(e => {
        if (vigente) {
          setError(e instanceof Error
            ? e.message
            : 'No se pudo consultar la agenda.')
        }
      })
      .finally(() => {
        if (vigente) setCargando(false)
      })

    return () => { vigente = false }
  }, [fecha, revision])

  function cambiarDia(dias: number) {
    const nuevaFecha = new Date(`${fecha}T12:00:00-05:00`)
    nuevaFecha.setUTCDate(nuevaFecha.getUTCDate() + dias)
    cambiarFecha(nuevaFecha.toISOString().slice(0, 10))
  }

  const fechaVisible = new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${fecha}T12:00:00-05:00`))

  const citasOrdenadas = [...citas].sort(
    (a, b) => a.hora.localeCompare(b.hora)
  )

  return (
    <DoctorLayout>
      <div className="doctor-page">

        <section className="doctor-heading">
          <div>
            <span>Agenda médica</span>
            <h1>Mi agenda</h1>
            <p>
              Consulta las citas que tienes asignadas según
              fecha y horario.
            </p>
          </div>

          <div className="doctor-heading-icon">
            <CalendarDays size={27} />
          </div>
        </section>

        <section className="doctor-section-card">

          <div className="agenda-toolbar">
            <button
              type="button"
              aria-label="Día anterior"
              onClick={() => cambiarDia(-1)}
            >
              <ChevronLeft size={18} />
            </button>

            <div>
              <span>Fecha seleccionada</span>
              <strong>{fechaVisible}</strong>
            </div>

            <button
              type="button"
              aria-label="Día siguiente"
              onClick={() => cambiarDia(1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            margin: '16px 0',
          }}>
            <input
              type="date"
              aria-label="Seleccionar fecha de agenda"
              value={fecha}
              onChange={e => {
                cambiarFecha(e.target.value)
              }}
            />

            <button
              type="button"
              className="doctor-view-button"
              onClick={() => cambiarFecha(fechaActualLima())}
            >
              Hoy
            </button>
          </div>

          {cargando && (
            <p role="status">Consultando agenda médica...</p>
          )}

          {error && (
            <div role="alert">
              <p>{error}</p>

              <button
                type="button"
                className="doctor-view-button"
                onClick={() => recargar()}
              >
                Intentar nuevamente
              </button>
            </div>
          )}

          {!cargando && !error && (
            <>
              <p role="status">
                {citas.length} {citas.length === 1
                  ? 'cita registrada'
                  : 'citas registradas'} para esta fecha.
              </p>

              <div className="agenda-list">
                {citasOrdenadas.map(cita => (
                  <article
                    key={cita.id_cita}
                    className="agenda-item"
                  >
                    <div className="agenda-time">
                      <Clock3 size={16} />
                      <strong>{formatearHoraDoctor(cita.hora)}</strong>
                    </div>

                    <div className="agenda-patient">
                      <div className="doctor-patient-avatar small">
                        <UserRound size={19} />
                      </div>

                      <div>
                        <strong>{cita.paciente}</strong>
                        <span>
                          {cita.especialidad} · {cita.duracion_minutos} min
                        </span>
                      </div>
                    </div>

                    <div className="agenda-location">
                      <MapPin size={15} />
                      Sede {cita.sede}
                    </div>

                    <span className={`doctor-status ${
                      CLASE_ESTADO[cita.estado] ?? ''
                    }`}>
                      {ESTADOS_DOCTOR[cita.estado]}
                    </span>
                  </article>
                ))}

                {citasOrdenadas.length === 0 && (
                  <div style={{
                    textAlign: 'center',
                    padding: 32,
                  }}>
                    <CalendarDays size={30} />

                    <h3>No tienes citas para esta fecha</h3>

                    <p>
                      Selecciona otro día para consultar
                      tus atenciones programadas.
                    </p>
                  </div>
                )}
              </div>
            </>
          )}

        </section>
      </div>
    </DoctorLayout>
  )
}

export default DoctorAgendaPage