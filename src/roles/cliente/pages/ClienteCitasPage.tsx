import { useHoraActual } from '../../../ui/useHoraActual'
import { useEffect, useState } from 'react'

import {
  CalendarDays,
  CalendarClock,
  Clock3,
  MapPin,
  Stethoscope,
  Search,
  XCircle,
  CheckCircle2,
} from 'lucide-react'

import { useNavigate } from 'react-router-dom'

import ClienteLayout from '../components/ClienteLayout'

import {
  clienteService,
  formatearFecha,
  formatearHora,
} from '../../../services/clienteService'

import type {
  CitaCliente,
} from '../../../services/clienteService'

import type {
  Consulta,
} from '../../../services/promotorService'

import '../styles/ClienteConsultasPage.css'

const ESTADOS: Record<string, string> = {
  AGENDADA: 'Agendada',
  ATENDIDA: 'Atendida',
  CANCELADA: 'Cancelada',
  NO_ASISTIO: 'No asistió',
}

function ClienteCitasPage() {
  const horaActual = useHoraActual()
  const navigate = useNavigate()

  const [citas, setCitas] =
    useState<CitaCliente[]>([])

  const [consultas, setConsultas] =
    useState<Consulta[]>([])

  const [filtro, setFiltro] =
    useState('TODAS')

  const [busqueda, setBusqueda] =
    useState('')

  const [cargando, setCargando] =
    useState(true)

  const [procesando, setProcesando] =
    useState(false)

  const [error, setError] =
    useState('')

  const [mensaje, setMensaje] =
    useState('')

  const [citaCancelar, setCitaCancelar] =
    useState<CitaCliente | null>(null)

  const [motivo, setMotivo] =
    useState('')

  useEffect(() => {
    let vigente = true

    Promise.all([
      clienteService.listarCitas(),
      clienteService.listarConsultas(),
    ])
      .then(([datosCitas, datosConsultas]) => {
        if (!vigente) return

        setCitas(datosCitas)
        setConsultas(datosConsultas)
      })
      .catch((e: Error) => {
        if (vigente) setError(e.message)
      })
      .finally(() => {
        if (vigente) setCargando(false)
      })

    return () => {
      vigente = false
    }
  }, [])

  function obtenerConsulta(idConsulta: number) {
    return consultas.find(
      (c) => c.id_consulta === idConsulta
    )
  }

  function obtenerNombreDoctor(cita: CitaCliente) {
    const usuario = cita.doctor?.usuario

    return usuario
      ? `${usuario.nombres} ${usuario.apellidos}`
      : 'Médico no registrado'
  }

  function puedeGestionar(cita: CitaCliente, instante = horaActual) {
    return (
      cita.estado === 'AGENDADA' &&
      new Date(cita.fecha_inicio).getTime() > instante
    )
  }

  function abrirCancelacion(cita: CitaCliente) {
    setCitaCancelar(cita)
    setMotivo('')
    setError('')
    setMensaje('')
  }

  async function confirmarCancelacion() {
    if (!citaCancelar || procesando) return

    if (!puedeGestionar(citaCancelar, Date.now())) {
      setError(
        'Esta cita ya no puede ser cancelada.'
      )
      return
    }

    setProcesando(true)
    setError('')
    setMensaje('')

    try {
      const resultado =
        await clienteService.cancelar(
          citaCancelar.id_cita,
          motivo.trim()
        )

      if (!resultado.exito) {
        throw new Error(
          resultado.mensaje ??
          'No se pudo cancelar la cita.'
        )
      }

      const idCancelada = citaCancelar.id_cita

      setCitas((actuales) =>
        actuales.map((cita) =>
          cita.id_cita === idCancelada
            ? {
                ...cita,
                estado: 'CANCELADA',
                motivo_cancelacion: motivo.trim(),
              }
            : cita
        )
      )

      setCitaCancelar(null)
      setMotivo('')

      setMensaje(
        'Tu cita fue cancelada correctamente.'
      )

      try {
        const [datosCitas, datosConsultas] =
          await Promise.all([
            clienteService.listarCitas(),
            clienteService.listarConsultas(),
          ])

        setCitas(datosCitas)
        setConsultas(datosConsultas)
      } catch {
        setError(
          'La cita fue cancelada, pero no se pudo actualizar toda la información. Recarga la página.'
        )
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo completar la cancelación.'
      )
    } finally {
      setProcesando(false)
    }
  }

  const citasFiltradas = citas
    .filter((cita) => {
      const texto = [
        cita.id_cita,
        cita.id_consulta,
        obtenerNombreDoctor(cita),
        cita.doctor?.especialidad?.nombre,
        cita.sede?.nombre,
        ESTADOS[cita.estado],
      ].join(' ').toLowerCase()

      return (
        texto.includes(
          busqueda.trim().toLowerCase()
        ) &&
        (
          filtro === 'TODAS' ||
          cita.estado === filtro
        )
      )
    })
    .sort((a, b) => {
      const prioridad =
        Number(puedeGestionar(b)) -
        Number(puedeGestionar(a))

      if (prioridad !== 0) return prioridad

      const fechaA =
        new Date(a.fecha_inicio).getTime()

      const fechaB =
        new Date(b.fecha_inicio).getTime()

      return puedeGestionar(a)
        ? fechaA - fechaB
        : fechaB - fechaA
    })

  return (
    <ClienteLayout>
      <div className="consultas-page">

        <section className="consultas-heading">
          <div>
            <span className="consultas-eyebrow">
              Gestión de citas
            </span>

            <h1>Mis citas médicas</h1>

            <p>
              Consulta tus próximas citas,
              reprogramaciones e historial de atención.
            </p>
          </div>

          <div className="consultas-heading-icon">
            <CalendarDays size={30} />
          </div>
        </section>

        <section className="consultas-filters">
          <div className="consultas-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Buscar cita..."
              aria-label="Buscar cita médica"
              value={busqueda}
              onChange={(e) =>
                setBusqueda(e.target.value)
              }
            />
          </div>

          <select
            value={filtro}
            aria-label="Filtrar citas por estado"
            onChange={(e) =>
              setFiltro(e.target.value)
            }
          >
            <option value="TODAS">
              Todas las citas
            </option>

            <option value="AGENDADA">
              Agendadas
            </option>

            <option value="ATENDIDA">
              Atendidas
            </option>

            <option value="CANCELADA">
              Canceladas
            </option>

            <option value="NO_ASISTIO">
              No asistió
            </option>
          </select>

          <button
            type="button"
            className="consulta-primary-button"
            onClick={() =>
              navigate('/cliente/disponibilidad')
            }
          >
            <CalendarDays size={17} />
            Agendar cita
          </button>
        </section>

        {cargando && (
          <p role="status">
            Cargando tus citas...
          </p>
        )}

        {error && (
          <article
            className="consulta-card"
            role="alert"
          >
            {error}
          </article>
        )}

        {mensaje && (
          <article
            className="consulta-card"
            role="status"
          >
            <CheckCircle2 size={22} />
            <p>{mensaje}</p>
          </article>
        )}

        {!cargando &&
          !error &&
          citasFiltradas.length === 0 && (
            <article className="consulta-card">
              <h2>No se encontraron citas</h2>

              <p>
                No tienes citas que coincidan
                con los filtros seleccionados.
              </p>

              <button
                type="button"
                className="consulta-primary-button"
                onClick={() =>
                  navigate('/cliente/consultas')
                }
              >
                Ver mis consultas
              </button>
            </article>
          )}

        <section className="consultas-list">
          {citasFiltradas.map((cita) => {
            const consulta =
              obtenerConsulta(cita.id_consulta)

            const restantes =
              consulta?.reprogramaciones_restantes

            const gestionable =
              puedeGestionar(cita)

            const puedeReprogramar =
              gestionable &&
              (restantes ?? 0) > 0

            const estadoPago =
              consulta?.estado_pago ??
              cita.consulta?.estado_pago

            return (
              <article
                className="consulta-card"
                key={cita.id_cita}
              >
                <div className="consulta-main">
                  <div className="consulta-icon">
                    <Stethoscope size={25} />
                  </div>

                  <div className="consulta-title">
                    <div className="consulta-title-row">
                      <div>
                        <span className="consulta-number">
                          Cita #{cita.id_cita}
                        </span>

                        <h2>
                          {
                            cita.doctor?.especialidad
                              ?.nombre
                            ?? 'Consulta médica'
                          }
                        </h2>
                      </div>

                      <span
                        className={
                          `consulta-status ${
                            cita.estado.toLowerCase()
                          }`
                        }
                      >
                        {
                          ESTADOS[cita.estado]
                          ?? cita.estado
                        }
                      </span>
                    </div>

                    <p>
                      {obtenerNombreDoctor(cita)}
                    </p>
                  </div>
                </div>

                <div className="consulta-information-grid">

                  <div className="consulta-information-item">
                    <CalendarDays size={18} />

                    <div>
                      <span>Fecha de atención</span>

                      <strong>
                        {
                          formatearFecha(
                            cita.fecha_inicio
                          )
                        }
                      </strong>
                    </div>
                  </div>

                  <div className="consulta-information-item">
                    <Clock3 size={18} />

                    <div>
                      <span>Horario</span>

                      <strong>
                        {
                          formatearHora(
                            cita.fecha_inicio
                          )
                        }
                        {' - '}
                        {
                          formatearHora(
                            cita.fecha_fin
                          )
                        }
                      </strong>

                      <small>
                        {cita.duracion_minutos} minutos
                      </small>
                    </div>
                  </div>

                  <div className="consulta-information-item">
                    <MapPin size={18} />

                    <div>
                      <span>Sede</span>

                      <strong>
                        {
                          cita.sede?.nombre
                          ?? 'No registrada'
                        }
                      </strong>

                      {cita.sede?.direccion && (
                        <small>
                          {cita.sede.direccion}
                        </small>
                      )}
                    </div>
                  </div>

                  <div className="consulta-information-item">
                    <CalendarClock size={18} />

                    <div>
                      <span>
                        Reprogramaciones restantes
                      </span>

                      <strong>
                        {restantes ?? 'No disponible'}
                        {restantes != null ? ' de 2' : ''}
                      </strong>
                    </div>
                  </div>

                  <div className="consulta-information-item">
                    <div>
                      <span>Consulta asociada</span>

                      <strong>
                        #{cita.id_consulta}
                      </strong>
                    </div>
                  </div>

                  <div className="consulta-information-item">
                    <div>
                      <span>Estado de pago</span>

                      <strong>
                        {estadoPago ?? 'No disponible'}
                      </strong>
                    </div>
                  </div>
                </div>

                {gestionable && (
                  <div className="consulta-message">
                    <div>
                      <strong>
                        Recuerda tu próxima cita
                      </strong>

                      <p>
                        Debes llegar 20 minutos antes
                        de la atención.
                      </p>

                      {estadoPago === 'PENDIENTE' && (
                        <p>
                          Completa el pago antes
                          de recibir atención médica.
                        </p>
                      )}

                      {restantes === 0 && (
                        <p>
                          Alcanzaste el límite de
                          reprogramaciones disponibles.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {cita.estado === 'AGENDADA' &&
                  !gestionable && (
                    <div className="consulta-message">
                      <p>
                        El horario de atención ya comenzó.
                        Comunícate con recepción si
                        necesitas asistencia.
                      </p>
                    </div>
                  )}

                {cita.estado === 'CANCELADA' &&
                  cita.motivo_cancelacion && (
                    <div className="consulta-message">
                      <div>
                        <strong>
                          Motivo de cancelación
                        </strong>

                        <p>
                          {cita.motivo_cancelacion}
                        </p>
                      </div>
                    </div>
                  )}

                <div className="consulta-actions">
                  <button
                    type="button"
                    className="consulta-secondary-button"
                    disabled={procesando}
                    onClick={() =>
                      navigate(
                        `/cliente/consultas/${cita.id_consulta}`
                      )
                    }
                  >
                    Ver consulta
                  </button>

                  {puedeReprogramar && (
                    <button
                      type="button"
                      className="consulta-primary-button"
                      disabled={procesando}
                      onClick={() =>
                        navigate(
                          `/cliente/disponibilidad?modo=reprogramar&cita=${cita.id_cita}&consulta=${cita.id_consulta}`
                        )
                      }
                    >
                      <CalendarClock size={17} />
                      Reprogramar
                    </button>
                  )}

                  {gestionable && (
                    <button
                      type="button"
                      className="consulta-secondary-button"
                      disabled={procesando}
                      onClick={() =>
                        abrirCancelacion(cita)
                      }
                    >
                      <XCircle size={17} />
                      Cancelar cita
                    </button>
                  )}
                </div>

                {citaCancelar?.id_cita ===
                  cita.id_cita && (
                    <section
                      className="consulta-message"
                      aria-label="Confirmar cancelación"
                    >
                      <div>
                        <h3>
                          ¿Deseas cancelar esta cita?
                        </h3>

                        <p>
                          Se liberará el horario
                          reservado. La disponibilidad
                          de tu consulta dependerá
                          de su vigencia.
                        </p>

                        <label>
                          Motivo de cancelación

                          <textarea
                            value={motivo}
                            maxLength={250}
                            disabled={procesando}
                            placeholder="Escribe el motivo (opcional)"
                            onChange={(e) =>
                              setMotivo(e.target.value)
                            }
                          />
                        </label>
                      </div>

                      <div className="consulta-actions">
                        <button
                          type="button"
                          className="consulta-secondary-button"
                          disabled={procesando}
                          onClick={() => {
                            setCitaCancelar(null)
                            setMotivo('')
                          }}
                        >
                          Conservar cita
                        </button>

                        <button
                          type="button"
                          className="consulta-primary-button"
                          disabled={procesando}
                          onClick={confirmarCancelacion}
                        >
                          <XCircle size={17} />

                          {procesando
                            ? 'Cancelando...'
                            : 'Confirmar cancelación'}
                        </button>
                      </div>
                    </section>
                  )}
              </article>
            )
          })}
        </section>
      </div>
    </ClienteLayout>
  )
}

export default ClienteCitasPage