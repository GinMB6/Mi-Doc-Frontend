import { useHoraActual } from '../../../ui/useHoraActual'
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  Search,
  Stethoscope,
} from 'lucide-react'

import {
  useNavigate,
  useSearchParams,
} from 'react-router-dom'

import ClienteLayout from '../components/ClienteLayout'

import {
  clienteService,
  fechaActualLima,
  formatearFecha,
  formatearHora,
} from '../../../services/clienteService'

import type {
  CitaCliente,
} from '../../../services/clienteService'

import type {
  Consulta,
  Sede,
  Especialidad,
  DoctorDisponible,
  HorarioDisponible,
} from '../../../services/promotorService'

import { ApiError } from '../../../services/api'
import ErrorCampo from '../../../ui/ErrorCampo'
import { enfocarElemento, useErroresCampos } from '../../../ui/useErroresCampos'
import '../styles/ClienteDisponibilidadPage.css'
import '../styles/ClienteConsultasPage.css'

function ClienteDisponibilidadPage() {
  const horaActual = useHoraActual()
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const esReprogramacion =
    params.get('modo') === 'reprogramar'

  const consultaParam =
    Number(params.get('consulta')) || 0

  const citaParam =
    Number(params.get('cita')) || 0

  const [consultas, setConsultas] =
    useState<Consulta[]>([])

  const [citaActual, setCitaActual] =
    useState<CitaCliente | null>(null)

  const [idConsulta, setIdConsulta] =
    useState(consultaParam)

  const [sedes, setSedes] =
    useState<Sede[]>([])

  const [especialidades, setEspecialidades] =
    useState<Especialidad[]>([])

  const [doctores, setDoctores] =
    useState<DoctorDisponible[]>([])

  const [idSede, setIdSede] =
    useState(0)

  const [idEspecialidad, setIdEspecialidad] =
    useState(0)

  const [fecha, setFecha] =
    useState(fechaActualLima)

  const [seleccion, setSeleccion] =
    useState<{
      doctor: DoctorDisponible
      horario: HorarioDisponible
    } | null>(null)

  const [motivo, setMotivo] =
    useState('')

  const [cargando, setCargando] =
    useState(true)

  const [error, setError] =
    useState('')

  const [falloConfirmacion, establecerFalloConfirmacion] =
    useState<{ mensaje: string; requiereActualizarHorarios: boolean } | null>(null)
  const [errorBusqueda, establecerErrorBusqueda] = useState('')
  const { errores, mostrarErrores, limpiarError, describirCampo } =
    useErroresCampos<'cita-sede' | 'cita-especialidad' | 'cita-fecha'>()

  const [busquedaRealizada, setBusquedaRealizada] =
    useState(false)

  const [mostrarConfirmacion, setMostrarConfirmacion] =
    useState(false)

  const [confirmada, setConfirmada] =
    useState(false)

  const [idCitaConfirmada, setIdCitaConfirmada] =
    useState<number | null>(null)

  useEffect(() => {
    let vigente = true

    Promise.all([
      clienteService.listarConsultas(),
      clienteService.listarSedes(),
      clienteService.listarCitas(),
    ])
      .then(([datosConsultas, datosSedes, citas]) => {
        if (!vigente) return

        setConsultas(datosConsultas)
        setSedes(datosSedes)

        if (esReprogramacion) {
          const actual = citas.find(
            (c) =>
              c.estado === 'AGENDADA' &&
              (
                citaParam
                  ? c.id_cita === citaParam
                  : c.id_consulta === consultaParam
              )
          )

          if (!actual) {
            throw new Error(
              'No se encontró una cita activa para reprogramar.'
            )
          }

          setCitaActual(actual)
          setIdConsulta(actual.id_consulta)
          setIdSede(actual.id_sede)

          const asociada = datosConsultas.find(
            (c) =>
              c.id_consulta === actual.id_consulta
          )

          if (
            !asociada ||
            asociada.reprogramaciones_restantes <= 0
          ) {
            throw new Error(
              'No tienes reprogramaciones disponibles.'
            )
          }

          if (
            new Date(actual.fecha_inicio).getTime()
            <= Date.now()
          ) {
            throw new Error(
              'La cita ya comenzó y no puede reprogramarse.'
            )
          }
        } else {
          const disponibles = datosConsultas.filter(
            (c) =>
              c.estado_consulta === 'DISPONIBLE'
          )

          setIdConsulta(
            disponibles.some(
              (c) =>
                c.id_consulta === consultaParam
            )
              ? consultaParam
              : disponibles[0]?.id_consulta ?? 0
          )
        }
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
  }, [
    esReprogramacion,
    consultaParam,
    citaParam,
  ])

  useEffect(() => {
    if (!idSede) return

    let vigente = true

    clienteService
      .listarEspecialidades(idSede)
      .then((datos) => {
        if (!vigente) return

        setEspecialidades(datos)

        if (esReprogramacion && citaActual) {
          const especialidad = datos.find(
            (e) =>
              e.nombre ===
              citaActual.doctor?.especialidad?.nombre
          )

          setIdEspecialidad(
            especialidad?.id_especialidad ?? 0
          )
        }
      })
      .catch((e: Error) => {
        if (vigente) setError(e.message)
      })

    return () => {
      vigente = false
    }
  }, [
    idSede,
    esReprogramacion,
    citaActual,
  ])

  const consulta = consultas.find(
    (c) => c.id_consulta === idConsulta
  )

  const sede = sedes.find(
    (s) => s.id_sede === idSede
  )

  const especialidad = especialidades.find(
    (e) =>
      e.id_especialidad === idEspecialidad
  )

  const puedeGestionar = Boolean(
    consulta &&
    (
      esReprogramacion
        ? citaActual &&
          consulta.estado_consulta === 'AGENDADA' &&
          consulta.reprogramaciones_restantes > 0 &&
          new Date(citaActual.fecha_inicio).getTime()
            > horaActual
        : consulta.estado_consulta === 'DISPONIBLE'
    )
  )

  function limpiarHorarios() {
    setDoctores([])
    setSeleccion(null)
    setBusquedaRealizada(false)
    setMostrarConfirmacion(false)
    establecerFalloConfirmacion(null)
    establecerErrorBusqueda('')
    setError('')
  }

  async function buscarHorarios() {
    if (cargando || !puedeGestionar || !consulta) return
    limpiarHorarios()

    if (mostrarErrores({
      'cita-sede': idSede ? undefined : 'Selecciona la sede de atención.',
      'cita-especialidad': idSede && !idEspecialidad ? 'Selecciona la especialidad.' : undefined,
      'cita-fecha': !fecha
        ? 'Ingresa la fecha de atención.'
        : fecha < fechaActualLima() || fecha > consulta.fecha_vencimiento.slice(0, 10)
          ? 'Elige una fecha dentro de la vigencia de tu consulta.'
          : undefined,
    })) return

    setCargando(true)

    try {
      const datos =
        await clienteService.obtenerDisponibilidad(
          idSede,
          idEspecialidad,
          fecha
        )

      setDoctores(
        esReprogramacion && citaActual
          ? datos.filter(
              (d) =>
                d.idDoctor === citaActual.id_doctor
            )
          : datos
      )

      setBusquedaRealizada(true)
      enfocarElemento('titulo-horarios-cita')
    } catch (e) {
      establecerErrorBusqueda(
        e instanceof Error
          ? e.message
          : 'No se pudo consultar la disponibilidad.'
      )
      enfocarElemento('error-buscar-horarios')
    } finally {
      setCargando(false)
    }
  }

  async function confirmarCita() {
    if (
      cargando ||
      falloConfirmacion?.requiereActualizarHorarios ||
      !seleccion ||
      !consulta ||
      !puedeGestionar
    ) {
      return
    }

    establecerFalloConfirmacion(null)
    setCargando(true)

    try {
      const resultado =
        esReprogramacion && citaActual
          ? await clienteService.reprogramar(
              citaActual.id_cita,
              seleccion.horario.fechaInicio,
              motivo.trim()
            )
          : await clienteService.agendar(
              consulta.id_consulta,
              seleccion.doctor.idDoctor,
              seleccion.horario.fechaInicio
            )

      if (!resultado.exito) {
        throw new Error(
          resultado.mensaje ??
          'No se pudo registrar la operación.'
        )
      }

      setIdCitaConfirmada(
        resultado.id_cita ??
        citaActual?.id_cita ??
        null
      )

      setConfirmada(true)
      setMostrarConfirmacion(false)
      enfocarElemento('titulo-cita-confirmada')
    } catch (e) {
      establecerFalloConfirmacion({
        mensaje: e instanceof Error ? e.message : 'No se pudo confirmar la cita.',
        requiereActualizarHorarios: e instanceof ApiError && e.status === 409,
      })
      enfocarElemento('error-confirmar-cita', 'center')
    } finally {
      setCargando(false)
    }
  }

  if (confirmada && seleccion) {
    return (
      <ClienteLayout>
        <div className="consultas-page">
          <article className="consulta-card">
            <div className="consulta-icon">
              <CheckCircle2 size={34} />
            </div>

            <h1 id="titulo-cita-confirmada" tabIndex={-1}>
              {esReprogramacion
                ? '¡Cita reprogramada!'
                : '¡Cita agendada!'}
            </h1>

            <p>
              Tu operación se registró correctamente.
            </p>

            {idCitaConfirmada !== null && (
              <p>Cita N.º {idCitaConfirmada}</p>
            )}

            <div className="consulta-information-grid">
              <div className="consulta-information-item">
                <Stethoscope size={18} />

                <div>
                  <span>Médico</span>
                  <strong>
                    {seleccion.doctor.nombreDoctor}
                  </strong>
                </div>
              </div>

              <div className="consulta-information-item">
                <MapPin size={18} />

                <div>
                  <span>Sede</span>
                  <strong>{sede?.nombre}</strong>
                </div>
              </div>

              <div className="consulta-information-item">
                <CalendarDays size={18} />

                <div>
                  <span>Fecha</span>
                  <strong>
                    {
                      formatearFecha(
                        seleccion.horario.fechaInicio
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
                        seleccion.horario.fechaInicio
                      )
                    }
                  </strong>
                </div>
              </div>
            </div>

            <div className="consulta-message">
              <div>
                <strong>Recuerda</strong>

                <p>
                  Debes llegar 20 minutos antes
                  de tu cita.
                </p>

                {consulta?.estado_pago ===
                  'PENDIENTE' && (
                    <p>
                      Completa el pago antes
                      de recibir atención.
                    </p>
                  )}

                <p>
                  La confirmación por correo
                  será procesada por el sistema.
                </p>
              </div>
            </div>

            <div className="consulta-actions">
              <button
                className="consulta-primary-button"
                onClick={() =>
                  navigate('/cliente/citas')
                }
              >
                Ver mis citas
              </button>

              <button
                className="consulta-secondary-button"
                onClick={() =>
                  navigate('/cliente/inicio')
                }
              >
                Volver al inicio
              </button>
            </div>
          </article>
        </div>
      </ClienteLayout>
    )
  }

  return (
    <ClienteLayout>
      <div className="consultas-page">
        <button
          type="button"
          className="consulta-secondary-button"
          disabled={cargando}
          onClick={() =>
            navigate(
              esReprogramacion
                ? '/cliente/citas'
                : '/cliente/consultas'
            )
          }
        >
          <ArrowLeft size={17} />
          Volver
        </button>

        <section className="consultas-heading">
          <div>
            <span className="consultas-eyebrow">
              Disponibilidad médica
            </span>

            <h1>
              {esReprogramacion
                ? 'Reprogramar cita'
                : 'Agendar cita'}
            </h1>

            <p>
              {esReprogramacion
                ? 'Selecciona un nuevo horario para tu cita.'
                : 'Encuentra un horario médico disponible.'}
            </p>
          </div>

          <div className="consultas-heading-icon">
            <CalendarDays size={30} />
          </div>
        </section>

        {error && (
          <article
            className="consulta-card"
            role="alert"
          >
            {error}
          </article>
        )}

        {cargando && (
          <p role="status">
            Procesando información...
          </p>
        )}

        {esReprogramacion && citaActual && (
          <article className="consulta-card">
            <h2>Tu cita actual</h2>

            <p>
              {
                citaActual.doctor?.especialidad?.nombre
              }
            </p>

            <p>
              {
                citaActual.doctor?.usuario?.nombres
              }{' '}
              {
                citaActual.doctor?.usuario?.apellidos
              }
            </p>

            <p>
              {formatearFecha(citaActual.fecha_inicio)}
              {' — '}
              {formatearHora(citaActual.fecha_inicio)}
            </p>

            <p>
              Sede: {citaActual.sede?.nombre}
            </p>

            <p>
              Reprogramaciones restantes:{' '}
              {
                consulta?.reprogramaciones_restantes
                ?? 'No disponible'
              }
            </p>
          </article>
        )}

        <article className="consulta-card">
          <h2>1. Selecciona tu consulta</h2>

          <label>
            Consulta adquirida

            <select
              value={idConsulta}
              disabled={
                esReprogramacion || cargando
              }
              onChange={(e) => {
                setIdConsulta(
                  Number(e.target.value)
                )
                limpiarHorarios()
              }}
            >
              <option value={0}>
                Selecciona una consulta
              </option>

              {consultas
                .filter(
                  (c) =>
                    esReprogramacion
                      ? c.id_consulta === idConsulta
                      : c.estado_consulta ===
                        'DISPONIBLE'
                )
                .map((c) => (
                  <option
                    key={c.id_consulta}
                    value={c.id_consulta}
                  >
                    #{c.id_consulta}
                    {' — S/ '}
                    {Number(c.precio).toFixed(2)}
                    {' — '}
                    {c.estado_pago}
                  </option>
                ))}
            </select>
          </label>

          {consulta && (
            <div className="consulta-information-grid">
              <div className="consulta-information-item">
                <div>
                  <span>Vigencia hasta</span>

                  <strong>
                    {
                      formatearFecha(
                        consulta.fecha_vencimiento
                      )
                    }
                  </strong>
                </div>
              </div>

              <div className="consulta-information-item">
                <div>
                  <span>Estado de pago</span>

                  <strong>
                    {consulta.estado_pago}
                  </strong>
                </div>
              </div>
            </div>
          )}

          {consulta?.estado_pago === 'PENDIENTE' && (
            <div className="consulta-message">
              <p>
                Puedes reservar tu cita, pero debes
                completar el pago antes de la atención.
              </p>
            </div>
          )}
        </article>

        {puedeGestionar && (
          <article className="consulta-card">
            <h2>2. Selecciona sede y especialidad</h2>

            <div className="consulta-information-grid agenda-filtros">
              <div>
                <label htmlFor="cita-sede">Sede</label>

                <select
                  id="cita-sede"
                  value={idSede}
                  {...describirCampo('cita-sede')}
                  disabled={
                    esReprogramacion || cargando
                  }
                  onChange={(e) => {
                    setIdSede(Number(e.target.value))
                    setIdEspecialidad(0)
                    setEspecialidades([])
                    limpiarError('cita-sede')
                    limpiarError('cita-especialidad')
                    limpiarHorarios()
                  }}
                >
                  <option value={0}>
                    Selecciona una sede
                  </option>

                  {sedes.map((s) => (
                    <option
                      key={s.id_sede}
                      value={s.id_sede}
                    >
                      {s.nombre}
                    </option>
                  ))}
                </select>
                <ErrorCampo campo="cita-sede" mensaje={errores['cita-sede']} />
              </div>

              <div>
                <label htmlFor="cita-especialidad">Especialidad</label>

                <select
                  id="cita-especialidad"
                  value={idEspecialidad}
                  {...describirCampo('cita-especialidad')}
                  disabled={
                    !idSede ||
                    esReprogramacion ||
                    cargando
                  }
                  onChange={(e) => {
                    setIdEspecialidad(
                      Number(e.target.value)
                    )
                    limpiarError('cita-especialidad')
                    limpiarHorarios()
                  }}
                >
                  <option value={0}>
                    Selecciona una especialidad
                  </option>

                  {especialidades.map((e) => (
                    <option
                      key={e.id_especialidad}
                      value={e.id_especialidad}
                    >
                      {e.nombre}
                    </option>
                  ))}
                </select>
                <ErrorCampo campo="cita-especialidad" mensaje={errores['cita-especialidad']} />
              </div>

              <div>
                <label htmlFor="cita-fecha">Fecha de atención</label>

                <input
                  id="cita-fecha"
                  type="date"
                  {...describirCampo('cita-fecha')}
                  value={fecha}
                  min={fechaActualLima()}
                  max={
                    consulta?.fecha_vencimiento
                      .slice(0, 10)
                  }
                  disabled={cargando}
                  onChange={(e) => {
                    setFecha(e.target.value)
                    limpiarError('cita-fecha')
                    limpiarHorarios()
                  }}
                />
                <ErrorCampo campo="cita-fecha" mensaje={errores['cita-fecha']} />
              </div>
            </div>

            {esReprogramacion && (
              <p>
                La reprogramación conserva el médico,
                la sede y la especialidad originales.
              </p>
            )}

            {errorBusqueda && (
              <p id="error-buscar-horarios" className="aviso-error" role="alert" tabIndex={-1}>
                {errorBusqueda}
              </p>
            )}

            <div className="consulta-actions">
              <button
                type="button"
                className="consulta-primary-button"
                disabled={cargando}
                onClick={buscarHorarios}
              >
                <Search size={17} />
                {cargando ? 'Buscando…' : 'Buscar disponibilidad'}
              </button>
            </div>
          </article>
        )}

        {busquedaRealizada && (
          <section className="consultas-list">
            <h2 id="titulo-horarios-cita" tabIndex={-1}>3. Selecciona médico y horario</h2>

            {doctores.every(
              (d) => d.horarios.length === 0
            ) && (
              <article className="consulta-card">
                <p>
                  No existen horarios disponibles
                  para la fecha seleccionada.
                  Intenta con otra fecha.
                </p>
              </article>
            )}

            {doctores.map((doctor) => (
              <article
                className="consulta-card"
                key={doctor.idDoctor}
              >
                <div className="consulta-main">
                  <div className="consulta-icon">
                    <Stethoscope size={25} />
                  </div>

                  <div className="consulta-title">
                    <h2>{doctor.nombreDoctor}</h2>
                    <p>{doctor.especialidad}</p>
                    <p>{sede?.nombre}</p>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  {doctor.horarios.map((horario) => {
                    const activo =
                      seleccion?.doctor.idDoctor ===
                        doctor.idDoctor &&
                      seleccion.horario.fechaInicio ===
                        horario.fechaInicio

                    return (
                      <button
                        type="button"
                        key={horario.fechaInicio}
                        disabled={cargando}
                        aria-pressed={activo}
                        className={
                          activo
                            ? 'consulta-primary-button'
                            : 'consulta-secondary-button'
                        }
                        onClick={() => {
                          setSeleccion({
                            doctor,
                            horario,
                          })

                          setMostrarConfirmacion(false)
                          if (!activo) establecerFalloConfirmacion(null)
                          setError('')
                        }}
                      >
                        <Clock3 size={15} />

                        {
                          formatearHora(
                            horario.fechaInicio
                          )
                        }
                      </button>
                    )
                  })}
                </div>
              </article>
            ))}
          </section>
        )}

        {seleccion && puedeGestionar && (
          <article className="consulta-card">
            <h2>4. Resumen de tu cita</h2>

            <div className="consulta-information-grid">
              <div className="consulta-information-item">
                <div>
                  <span>Médico</span>

                  <strong>
                    {seleccion.doctor.nombreDoctor}
                  </strong>
                </div>
              </div>

              <div className="consulta-information-item">
                <div>
                  <span>Especialidad</span>

                  <strong>
                    {especialidad?.nombre}
                  </strong>
                </div>
              </div>

              <div className="consulta-information-item">
                <div>
                  <span>Sede</span>
                  <strong>{sede?.nombre}</strong>
                </div>
              </div>

              <div className="consulta-information-item">
                <div>
                  <span>Fecha</span>

                  <strong>
                    {
                      formatearFecha(
                        seleccion.horario.fechaInicio
                      )
                    }
                  </strong>
                </div>
              </div>

              <div className="consulta-information-item">
                <div>
                  <span>Horario</span>

                  <strong>
                    {
                      formatearHora(
                        seleccion.horario.fechaInicio
                      )
                    }
                    {' - '}
                    {
                      formatearHora(
                        seleccion.horario.fechaFin
                      )
                    }
                  </strong>
                </div>
              </div>

              <div className="consulta-information-item">
                <div>
                  <span>Importe</span>

                  <strong>
                    S/ {
                      Number(consulta?.precio)
                        .toFixed(2)
                    }
                  </strong>
                </div>
              </div>
            </div>

            {esReprogramacion && (
              <label>
                Motivo de reprogramación

                <textarea
                  value={motivo}
                  maxLength={250}
                  disabled={cargando}
                  placeholder="Motivo del cambio (opcional)"
                  onChange={(e) =>
                    setMotivo(e.target.value)
                  }
                />
              </label>
            )}

            {!mostrarConfirmacion ? (
              <div className="consulta-actions">
                <button
                  type="button"
                  className="consulta-primary-button"
                  disabled={cargando}
                  onClick={() => {
                    setMostrarConfirmacion(true)
                    enfocarElemento('titulo-confirmar-cita')
                  }}
                >
                  Revisar cita
                </button>
              </div>
            ) : (
              <div className="consulta-message consulta-confirmacion">
                <div>
                  <h3 id="titulo-confirmar-cita" tabIndex={-1}>
                    {esReprogramacion ? 'Confirmar reprogramación' : 'Confirmar cita'}
                  </h3>

                  <p>
                    {esReprogramacion
                      ? 'Este cambio consumirá una de tus reprogramaciones disponibles.'
                      : 'Se reservará el horario seleccionado para tu consulta.'}
                  </p>

                </div>

                {falloConfirmacion && (
                  <p id="error-confirmar-cita" className="aviso-error" role="alert" tabIndex={-1}>
                    {falloConfirmacion.mensaje}
                  </p>
                )}

                <div className="consulta-actions">
                  <button
                    type="button"
                    className="consulta-secondary-button"
                    disabled={cargando}
                    onClick={() => {
                      setMostrarConfirmacion(false)
                      if (!falloConfirmacion?.requiereActualizarHorarios) establecerFalloConfirmacion(null)
                    }}
                  >
                    Volver al resumen
                  </button>

                  {falloConfirmacion?.requiereActualizarHorarios ? (
                    <button
                      type="button"
                      className="consulta-primary-button"
                      disabled={cargando}
                      onClick={buscarHorarios}
                    >
                      Actualizar horarios
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="consulta-primary-button"
                      disabled={cargando}
                      onClick={confirmarCita}
                    >
                      <CheckCircle2 size={17} />
                      {cargando
                        ? 'Procesando…'
                        : esReprogramacion ? 'Confirmar reprogramación' : 'Confirmar cita'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </article>
        )}
      </div>
    </ClienteLayout>
  )
}

export default ClienteDisponibilidadPage
