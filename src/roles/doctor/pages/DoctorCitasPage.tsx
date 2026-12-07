import DialogoModal from '../../../ui/DialogoModal'
import { useHoraActual } from '../../../ui/useHoraActual'
import { useEffect, useState } from 'react'
import {
  CalendarDays, Check, CheckCircle2,
  Clock3, MapPin, UserRound, X, XCircle,
} from 'lucide-react'

import DoctorLayout from '../components/DoctorLayout'
import {
  doctorService,
  obtenerInicioCita,
  puedeRegistrarResultado,
  formatearHoraDoctor,
  ESTADOS_DOCTOR,
} from '../../../services/doctorService'

import type {
  CitaDoctor,
  ResultadoAtencion,
} from '../../../services/doctorService'

import { formatearFecha } from '../../../services/clienteService'

import '../styles/DoctorPages.css'

function DoctorCitasPage() {
  const horaActual = useHoraActual()
  const [filtro, setFiltro] = useState<'PROXIMAS' | 'HISTORIAL'>('PROXIMAS')
  const [citas, setCitas] = useState<CitaDoctor[]>([])
  const [citaSeleccionada, setCitaSeleccionada] = useState<CitaDoctor | null>(null)
  const [resultadoPendiente, setResultadoPendiente] = useState<ResultadoAtencion | null>(null)

  const [cargando, setCargando] = useState(true)
  const [procesando, setProcesando] = useState(false)
  const [error, setError] = useState('')
  const [errorModal, setErrorModal] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [revision, setRevision] = useState(0)

  function recargar() {
    setCargando(true)
    setError('')
    setRevision(actual => actual + 1)
  }

  useEffect(() => {
    let vigente = true

    doctorService.consultarCitas()
      .then(respuesta => {
        if (vigente) setCitas(respuesta.citas)
      })
      .catch(e => {
        if (vigente) {
          setError(e instanceof Error
            ? e.message
            : 'No se pudieron consultar las citas.')
        }
      })
      .finally(() => {
        if (vigente) setCargando(false)
      })

    return () => { vigente = false }
  }, [revision])

  function abrirDetalle(cita: CitaDoctor) {
    setCitaSeleccionada(cita)
    setResultadoPendiente(null)
    setErrorModal('')
    setMensaje('')
  }

  function cerrarDetalle() {
    if (procesando) return

    setCitaSeleccionada(null)
    setResultadoPendiente(null)
    setErrorModal('')
  }

  async function registrarEstado() {
    if (!citaSeleccionada || !resultadoPendiente || procesando) return

    if (!puedeRegistrarResultado(citaSeleccionada)) {
      setErrorModal('La cita todavía no permite registrar un resultado.')
      return
    }

    setProcesando(true)
    setErrorModal('')
    setMensaje('')

    try {
      await doctorService.registrarResultado(
        citaSeleccionada.id_cita,
        resultadoPendiente
      )

      const idCita = citaSeleccionada.id_cita
      const nuevoEstado = resultadoPendiente

      setCitas(actual => actual.map(cita =>
        cita.id_cita === idCita
          ? { ...cita, estado: nuevoEstado }
          : cita
      ))

      setMensaje(
        nuevoEstado === 'ATENDIDA'
          ? 'La atención fue registrada correctamente.'
          : 'La inasistencia fue registrada correctamente.'
      )

      setCitaSeleccionada(null)
      setResultadoPendiente(null)
      setFiltro('HISTORIAL')
      recargar()

    } catch (e) {
      setErrorModal(e instanceof Error
        ? e.message
        : 'No se pudo registrar el resultado.')
    } finally {
      setProcesando(false)
    }
  }

  const citasFiltradas = citas
    .filter(cita =>
      filtro === 'PROXIMAS'
        ? cita.estado === 'AGENDADA'
        : cita.estado !== 'AGENDADA'
    )
    .sort((a, b) => {
      const diferencia =
        obtenerInicioCita(a).getTime() -
        obtenerInicioCita(b).getTime()

      return filtro === 'PROXIMAS'
        ? diferencia
        : -diferencia
    })

  const pendientes = citas.filter(
    cita => cita.estado === 'AGENDADA'
  ).length

  const historial = citas.length - pendientes

  return (
    <DoctorLayout>
      <div className="doctor-page">

        <section className="doctor-heading">
          <div>
            <span>Atenciones</span>
            <h1>Mis citas</h1>
            <p>
              Consulta tus atenciones pendientes y el historial
              de citas asignadas.
            </p>
          </div>

          <div className="doctor-heading-icon">
            <CalendarDays size={27} />
          </div>
        </section>

        <div className="doctor-tabs">
          <button
            type="button"
            className={filtro === 'PROXIMAS' ? 'active' : ''}
            aria-pressed={filtro === 'PROXIMAS'}
            onClick={() => setFiltro('PROXIMAS')}
          >
            Próximas y pendientes ({pendientes})
          </button>

          <button
            type="button"
            className={filtro === 'HISTORIAL' ? 'active' : ''}
            aria-pressed={filtro === 'HISTORIAL'}
            onClick={() => setFiltro('HISTORIAL')}
          >
            Historial ({historial})
          </button>
        </div>

        {mensaje && (
          <div className="doctor-history-notice" role="status">
            <CheckCircle2 size={18} />
            {mensaje}
          </div>
        )}

        <section className="doctor-section-card" aria-busy={cargando}>

          {cargando && (
            <p role="status">Consultando citas médicas...</p>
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
            <div className="doctor-citas-list">

              {citasFiltradas.map(cita => (
                <article key={cita.id_cita} className="doctor-cita-row">

                  <div className="doctor-patient-avatar">
                    <UserRound size={21} />
                  </div>

                  <div className="doctor-cita-patient">
                    <strong>{cita.paciente}</strong>
                    <span>{cita.especialidad}</span>
                  </div>

                  <div className="doctor-cita-detail">
                    <CalendarDays size={14} />
                    <span>
                      {formatearFecha(cita.fecha)}
                      <strong>{formatearHoraDoctor(cita.hora)}</strong>
                    </span>
                  </div>

                  <div className="doctor-cita-detail">
                    <MapPin size={14} />
                    <span>Sede {cita.sede}</span>
                  </div>

                  <span className={`doctor-status ${cita.estado.toLowerCase()}`}>
                    {cita.estado === 'AGENDADA'
                      ? 'Pendiente'
                      : ESTADOS_DOCTOR[cita.estado]}
                  </span>

                  <button
                    type="button"
                    className="doctor-view-button"
                    onClick={() => abrirDetalle(cita)}
                  >
                    Ver
                  </button>

                </article>
              ))}

              {citasFiltradas.length === 0 && (
                <div style={{ textAlign: 'center', padding: 32 }}>
                  <CalendarDays size={30} />

                  <h3>
                    {filtro === 'PROXIMAS'
                      ? 'No tienes citas pendientes'
                      : 'No tienes citas en el historial'}
                  </h3>

                  <p>
                    Las citas asignadas aparecerán automáticamente
                    en esta sección.
                  </p>
                </div>
              )}

            </div>
          )}
        </section>

        {citaSeleccionada && (
          <DialogoModal
            className="doctor-modal"
            tituloId="doctor-detalle-titulo"
            alCerrar={cerrarDetalle}
            ocupado={procesando}
          >

              <div className="doctor-modal-heading">
                <div>
                  <span>Detalle de cita #{citaSeleccionada.id_cita}</span>
                  <h2 id="doctor-detalle-titulo">
                    {citaSeleccionada.paciente}
                  </h2>
                </div>

                <button
                  type="button"
                  disabled={procesando}
                  onClick={cerrarDetalle}
                  aria-label="Cerrar"
                >
                  <X size={19} />
                </button>
              </div>

              <div className="doctor-modal-grid">
                {[
                  ['Paciente', citaSeleccionada.paciente],
                  ['Especialidad', citaSeleccionada.especialidad],
                  ['Sede', `Sede ${citaSeleccionada.sede}`],
                  ['Fecha', formatearFecha(citaSeleccionada.fecha)],
                  ['Hora', formatearHoraDoctor(citaSeleccionada.hora)],
                  ['Duración', `${citaSeleccionada.duracion_minutos} minutos`],
                  ['Estado', ESTADOS_DOCTOR[citaSeleccionada.estado]],
                ].map(([etiqueta, valor]) => (
                  <div key={etiqueta}>
                    <span>{etiqueta}</span>
                    <strong>{valor}</strong>
                  </div>
                ))}
              </div>

              {errorModal && (
                <p role="alert">{errorModal}</p>
              )}

              {citaSeleccionada.estado === 'AGENDADA' && (
                <div className="doctor-attention-actions">

                  <div>
                    <span>Registrar atención</span>

                    <p>
                      {puedeRegistrarResultado(citaSeleccionada, horaActual)
                        ? 'Selecciona el resultado de esta cita.'
                        : 'Podrás registrar el resultado desde la hora programada.'}
                    </p>
                  </div>

                  {!puedeRegistrarResultado(citaSeleccionada, horaActual) ? (
                    <div className="doctor-history-notice">
                      <Clock3 size={17} />
                      La cita todavía no ha comenzado.
                    </div>
                  ) : !resultadoPendiente ? (
                    <div className="doctor-attention-buttons">

                      <button
                        type="button"
                        className="attended"
                        disabled={procesando}
                        onClick={() => {
                          setErrorModal('')
                          setResultadoPendiente('ATENDIDA')
                        }}
                      >
                        <CheckCircle2 size={17} />
                        Marcar como atendida
                      </button>

                      <button
                        type="button"
                        className="missed"
                        disabled={procesando}
                        onClick={() => {
                          setErrorModal('')
                          setResultadoPendiente('NO_ASISTIO')
                        }}
                      >
                        <XCircle size={17} />
                        Marcar como no asistió
                      </button>

                    </div>
                  ) : (
                    <>

                      <div className="doctor-history-notice">
                        <div>
                          <strong>
                            ¿Confirmas este resultado?
                          </strong>

                          <p>
                            {resultadoPendiente === 'ATENDIDA'
                              ? 'La cita finalizará y la consulta quedará utilizada.'
                              : 'Se registrará la inasistencia y se actualizará la consulta según su vigencia.'}
                          </p>

                          <p>
                            El resultado quedará registrado con tu
                            identificación y fecha.
                          </p>
                        </div>
                      </div>

                      <div className="doctor-attention-buttons">

                        <button
                          type="button"
                          className="doctor-view-button"
                          disabled={procesando}
                          onClick={() => {
                            setResultadoPendiente(null)
                            setErrorModal('')
                          }}
                        >
                          Volver
                        </button>

                        <button
                          type="button"
                          className={
                            resultadoPendiente === 'ATENDIDA'
                              ? 'attended'
                              : 'missed'
                          }
                          disabled={procesando}
                          onClick={registrarEstado}
                        >
                          <Check size={17} />
                          {procesando
                            ? 'Registrando...'
                            : 'Confirmar resultado'}
                        </button>

                      </div>
                    </>
                  )}
                </div>
              )}

              {citaSeleccionada.estado !== 'AGENDADA' && (
                <div className="doctor-history-notice">
                  <Check size={17} />
                  Esta cita ya forma parte del historial.
                </div>
              )}

          </DialogoModal>
        )}

      </div>
    </DoctorLayout>
  )
}

export default DoctorCitasPage
