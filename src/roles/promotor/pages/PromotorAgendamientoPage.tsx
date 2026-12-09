import { useEffect, useState } from 'react'
import {
  CalendarPlus,
  CheckCircle2,
  Search,
} from 'lucide-react'
import {
  useNavigate,
  useSearchParams,
} from 'react-router-dom'

import PromotorLayout from '../components/PromotorLayout'
import {
  promotorService,
} from '../../../services/promotorService'

import type {
  ResultadoCliente,
  Sede,
  Especialidad,
  DoctorDisponible,
} from '../../../services/promotorService'

import { ApiError } from '../../../services/api'
import ErrorCampo from '../../../ui/ErrorCampo'
import { enfocarElemento, useErroresCampos } from '../../../ui/useErroresCampos'
import '../styles/PromotorPages.css'

function fechaLima() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

function PromotorAgendamientoPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const citaObjetivo = Number(params.get('reprogramar')) || 0

  const [dni, setDni] = useState(
    params.get('dni') ?? ''
  )

  const [cliente, setCliente] =
    useState<ResultadoCliente | null>(null)

  const [sedes, setSedes] = useState<Sede[]>([])
  const [especialidades, setEspecialidades] =
    useState<Especialidad[]>([])

  const [doctores, setDoctores] =
    useState<DoctorDisponible[]>([])

  const [idConsulta, setIdConsulta] =
    useState(Number(params.get('consulta')) || 0)

  const [idSede, setIdSede] = useState(0)

  const [idEspecialidad, setIdEspecialidad] =
    useState(0)

  const [fecha, setFecha] = useState(fechaLima)

  const [seleccion, setSeleccion] = useState<{
    idDoctor: number
    nombreDoctor: string
    fechaInicio: string
    hora: string
  } | null>(null)

  const [cargando, setCargando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState('')
  const [errorHorarios, establecerErrorHorarios] = useState('')
  const [falloConfirmacion, establecerFalloConfirmacion] =
    useState<{ mensaje: string; requiereActualizarHorarios: boolean } | null>(null)
  const { errores, mostrarErrores, limpiarError, describirCampo } =
    useErroresCampos<'agenda-promotor-dni' | 'agenda-promotor-sede' | 'agenda-promotor-especialidad' | 'agenda-promotor-fecha'>()
  const [mensaje, setMensaje] = useState('')
  const [busquedaRealizada, setBusquedaRealizada] =
    useState(false)

  const [idCita, setIdCita] =
    useState<number | null>(null)

  useEffect(() => {
    let vigente = true

    promotorService.listarSedes()
      .then((datos) => {
        if (vigente) setSedes(datos)
      })
      .catch((e: Error) => {
        if (vigente) setError(e.message)
      })

    return () => {
      vigente = false
    }
  }, [])

  useEffect(() => {
    if (!idSede) return

    let vigente = true

    promotorService.listarEspecialidades(idSede)
      .then((datos) => {
        if (!vigente) return
        setEspecialidades(datos)
        const nombre = cliente?.citas.find(c => c.id_cita === citaObjetivo)?.doctor?.especialidad?.nombre
        if (nombre) {
          setIdEspecialidad(datos.find(especialidad => especialidad.nombre === nombre)?.id_especialidad ?? 0)
        }
      })
      .catch((e: Error) => {
        if (vigente) setError(e.message)
      })

    return () => {
      vigente = false
    }
  }, [idSede, cliente, citaObjetivo])

  function limpiarHorarios() {
    setDoctores([])
    setSeleccion(null)
    setBusquedaRealizada(false)
    establecerErrorHorarios('')
    establecerFalloConfirmacion(null)
  }

  async function buscarCliente() {
    if (cargando) return
    setError('')
    setCliente(null)
    limpiarHorarios()

    if (mostrarErrores({
      'agenda-promotor-dni': /^\d{8}$/.test(dni) ? undefined : 'Ingresa los 8 dígitos del DNI del cliente.',
    })) return

    setCargando(true)

    try {
      const datos =
        await promotorService.buscarCliente(dni)

      if (citaObjetivo) {
        const cita = datos.citas.find(c => c.id_cita === citaObjetivo && c.estado === 'AGENDADA')
        const asociada = datos.consultas.find(c => c.id_consulta === cita?.id_consulta)
        if (!cita || !asociada || asociada.reprogramaciones_restantes < 1 ||
            Date.parse(cita.fecha_inicio) <= Date.now()) {
          throw new Error('La cita ya no está disponible para reprogramación.')
        }
        setIdConsulta(asociada.id_consulta)
        setIdSede(cita.id_sede)
        setCliente(datos)
        return
      }
      setCliente(datos)

      const disponibles = datos.consultas.filter(
        (c) => c.estado_consulta === 'DISPONIBLE'
      )

      setIdConsulta((actual) =>
        disponibles.some(
          (c) => c.id_consulta === actual
        )
          ? actual
          : disponibles[0]?.id_consulta ?? 0
      )
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'No se encontró al cliente.'
      )
    } finally {
      setCargando(false)
    }
  }

  const consulta = cliente?.consultas.find(
    (c) => c.id_consulta === idConsulta
  )

  const citaActual = cliente?.citas.find(c => c.id_cita === citaObjetivo)

  async function buscarHorarios() {
    if (cargando || !consulta) return
    limpiarHorarios()

    if (mostrarErrores({
      'agenda-promotor-sede': idSede ? undefined : 'Selecciona la sede de atención.',
      'agenda-promotor-especialidad': idSede && !idEspecialidad ? 'Selecciona la especialidad.' : undefined,
      'agenda-promotor-fecha': !fecha
        ? 'Ingresa la fecha de atención.'
        : fecha < fechaLima() || fecha > consulta.fecha_vencimiento.slice(0, 10)
          ? 'Elige una fecha dentro de la vigencia de la consulta.'
          : undefined,
    })) return

    setCargando(true)

    try {
      const disponibles = await promotorService.obtenerDisponibilidad(
        idSede, idEspecialidad, fecha,
      )
      setDoctores(citaActual
        ? disponibles.filter(doctor => doctor.idDoctor === citaActual.id_doctor)
        : disponibles)

      setBusquedaRealizada(true)
      enfocarElemento('titulo-horarios-promotor')
    } catch (e) {
      establecerErrorHorarios(
        e instanceof Error
          ? e.message
          : 'No se pudo obtener la disponibilidad.'
      )
      enfocarElemento('error-horarios-promotor', 'center')
    } finally {
      setCargando(false)
    }
  }

  async function confirmarCita() {
    if (!seleccion || !consulta || cargando || falloConfirmacion?.requiereActualizarHorarios) return

    establecerFalloConfirmacion(null)
    setCargando(true)

    try {
      const resultado = citaActual
        ? await promotorService.reprogramar(citaActual.id_cita, seleccion.fechaInicio, motivo.trim())
        : await promotorService.agendar(
          consulta.id_consulta,
          seleccion.idDoctor,
          seleccion.fechaInicio
        )

      if (!resultado.exito || (!resultado.id_cita && !citaActual)) {
        throw new Error(
          resultado.mensaje ??
          'No se pudo confirmar la cita.'
        )
      }

      setIdCita(resultado.id_cita ?? citaActual?.id_cita ?? null)

      setMensaje(
        citaActual ? 'La cita fue reprogramada.' : 'La cita fue registrada correctamente.'
      )
      enfocarElemento('titulo-cita-promotor')
    } catch (e) {
      establecerFalloConfirmacion({
        mensaje: e instanceof Error ? e.message : 'No se pudo registrar la cita.',
        requiereActualizarHorarios: e instanceof ApiError && e.status === 409,
      })
      enfocarElemento('error-cita-promotor', 'center')
    } finally {
      setCargando(false)
    }
  }

  if (idCita !== null) {
    return (
      <PromotorLayout>
        <div className="promotor-page">
          <section className="promotor-success-card">
            <div className="promotor-success-icon">
              <CheckCircle2 size={34} />
            </div>

            <h1 id="titulo-cita-promotor" tabIndex={-1}>{citaActual ? 'Cita reprogramada' : 'Cita agendada'}</h1>
            <p>{mensaje}</p>
            <p>Cita N.º {idCita}</p>
            <p>{seleccion?.nombreDoctor}</p>
            <p>{fecha} — {seleccion?.hora}</p>

            {consulta?.estado_pago === 'PENDIENTE' && (
              <p>
                El pago debe completarse antes
                de la atención.
              </p>
            )}

            <p>
              El cliente debe llegar 20 minutos antes.
            </p>

            <button
              className="promotor-primary-button"
              onClick={() =>
                navigate(
                  `/promotor/consultas?dni=${dni}`
                )
              }
            >
              Ver consultas
            </button>
          </section>
        </div>
      </PromotorLayout>
    )
  }

  return (
    <PromotorLayout>
      <div className="promotor-page">
        <section className="promotor-heading">
          <div>
            <span>Gestión de citas</span>
            <h1>Agendar cita</h1>
            <p>
              Selecciona una consulta y un horario
              médico disponible.
            </p>
          </div>

          <div className="promotor-heading-icon">
            <CalendarPlus size={25} />
          </div>
        </section>

        {error && (
          <section
            className="promotor-section-card"
            role="alert"
          >
            {error}
          </section>
        )}

        <section className="promotor-section-card">
          <div className="promotor-section-heading">
            <span>Paso 1</span>
            <h2>Identificar cliente</h2>
          </div>

          <form
            className="promotor-dni-search compact"
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              void buscarCliente()
            }}
          >
            <input
              id="agenda-promotor-dni"
              name="dni"
              value={dni}
              maxLength={8}
              inputMode="numeric"
              placeholder="DNI del cliente"
              aria-label="DNI del cliente"
              disabled={cargando}
              required
              {...describirCampo('agenda-promotor-dni')}
              onChange={(e) => {
                setDni(
                  e.target.value.replace(/\D/g, '')
                )
                setCliente(null)
                setIdConsulta(0)
                limpiarError('agenda-promotor-dni')
                setError('')
                limpiarHorarios()
              }}
            />

            <button
              type="submit"
              disabled={cargando}
            >
              <Search size={17} />
              Buscar cliente
            </button>
          </form>
          <ErrorCampo campo="agenda-promotor-dni" mensaje={errores['agenda-promotor-dni']} />

          {cliente && (
            <div className="promotor-client-found">
              <strong>
                {cliente.cliente.usuario.nombres}{' '}
                {cliente.cliente.usuario.apellidos}
              </strong>

              <CheckCircle2 size={22} />
            </div>
          )}
        </section>

        {cliente && (
          <section className="promotor-section-card">
            <div className="promotor-section-heading">
              <span>Paso 2</span>
              <h2>{citaActual ? 'Reprogramar cita' : 'Seleccionar consulta'}</h2>
            </div>

            <div className="promotor-form-grid">
              <label>
                {citaActual ? 'Consulta asociada' : 'Consulta disponible'}

                <select
                  value={idConsulta}
                  disabled={cargando || Boolean(citaActual)}
                  onChange={(e) => {
                    setIdConsulta(Number(e.target.value))
                    limpiarHorarios()
                  }}
                >
                  <option value={0}>
                    Selecciona una consulta
                  </option>

                  {cliente.consultas
                    .filter(
                      (c) =>
                        citaActual ? c.id_consulta === citaActual.id_consulta
                          : c.estado_consulta === 'DISPONIBLE'
                    )
                    .map((c) => (
                      <option
                        key={c.id_consulta}
                        value={c.id_consulta}
                      >
                        #{c.id_consulta} — S/{' '}
                        {Number(c.precio).toFixed(2)}
                        {' — '}{c.estado_pago}
                      </option>
                    ))}
                </select>
              </label>

              {consulta && (
                <label>
                  Vigencia hasta
                  <input
                    value={consulta.fecha_vencimiento}
                    readOnly
                  />
                </label>
              )}
            </div>

            {consulta?.estado_pago === 'PENDIENTE' && (
              <p className="promotor-purchase-note">
                Pago pendiente. Debe completarse antes
                de la atención médica.
              </p>
            )}
          </section>
        )}

        {consulta && (
          <>
            <section className="promotor-section-card">
              <div className="promotor-section-heading">
                <span>Paso 3</span>
                <h2>Buscar disponibilidad</h2>
              </div>

              <div className="promotor-form-grid">
                <div className="promotor-campo">
                  <label htmlFor="agenda-promotor-sede">Sede</label>

                  <select
                    id="agenda-promotor-sede"
                    value={idSede}
                    {...describirCampo('agenda-promotor-sede')}
                    disabled={cargando || Boolean(citaActual)}
                    onChange={(e) => {
                      setIdSede(Number(e.target.value))
                      setIdEspecialidad(0)
                      setEspecialidades([])
                      limpiarError('agenda-promotor-sede')
                      limpiarError('agenda-promotor-especialidad')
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
                  <ErrorCampo campo="agenda-promotor-sede" mensaje={errores['agenda-promotor-sede']} />
                </div>

                <div className="promotor-campo">
                  <label htmlFor="agenda-promotor-especialidad">Especialidad</label>

                  <select
                    id="agenda-promotor-especialidad"
                    value={idEspecialidad}
                    {...describirCampo('agenda-promotor-especialidad')}
                    disabled={!idSede || cargando || Boolean(citaActual)}
                    onChange={(e) => {
                      setIdEspecialidad(
                        Number(e.target.value)
                      )
                      limpiarError('agenda-promotor-especialidad')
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
                  <ErrorCampo campo="agenda-promotor-especialidad" mensaje={errores['agenda-promotor-especialidad']} />
                </div>

                <div className="promotor-campo">
                  <label htmlFor="agenda-promotor-fecha">Fecha de atención</label>

                  <input
                    id="agenda-promotor-fecha"
                    type="date"
                    value={fecha}
                    {...describirCampo('agenda-promotor-fecha')}
                    min={fechaLima()}
                    max={
                      consulta.fecha_vencimiento.slice(0, 10)
                    }
                    disabled={cargando}
                    onChange={(e) => {
                      setFecha(e.target.value)
                      limpiarError('agenda-promotor-fecha')
                      limpiarHorarios()
                    }}
                  />
                  <ErrorCampo campo="agenda-promotor-fecha" mensaje={errores['agenda-promotor-fecha']} />
                </div>
              </div>

              {errorHorarios && (
                <p id="error-horarios-promotor" className="aviso-error" role="alert" tabIndex={-1}>{errorHorarios}</p>
              )}

              <button
                className="promotor-primary-button"
                disabled={cargando}
                onClick={buscarHorarios}
              >
                <Search size={17} />
                {cargando ? 'Buscando…' : 'Buscar horarios'}
              </button>
            </section>

            {busquedaRealizada && (
              <section className="promotor-section-card">
                <div className="promotor-section-heading">
                  <span>Paso 4</span>
                  <h2 id="titulo-horarios-promotor" tabIndex={-1}>Horarios disponibles</h2>
                </div>

                {doctores.every(
                  (d) => d.horarios.length === 0
                ) && (
                  <p>
                    No existen horarios disponibles
                    para la fecha seleccionada.
                  </p>
                )}

                {doctores.map((doctor) => (
                  <section
                    key={doctor.idDoctor}
                    className="promotor-section-card"
                  >
                    <h3>{doctor.nombreDoctor}</h3>
                    <p>{doctor.especialidad}</p>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 8,
                      }}
                    >
                      {doctor.horarios.map((h) => {
                        const activo =
                          seleccion?.idDoctor ===
                            doctor.idDoctor &&
                          seleccion.fechaInicio ===
                            h.fechaInicio

                        return (
                          <button
                            key={h.fechaInicio}
                            type="button"
                            aria-pressed={activo}
                            disabled={cargando}
                            className={
                              activo
                                ? 'promotor-primary-button'
                                : 'promotor-secondary-button'
                            }
                            onClick={() => {
                              setSeleccion({
                                idDoctor: doctor.idDoctor,
                                nombreDoctor:
                                  doctor.nombreDoctor,
                                fechaInicio: h.fechaInicio,
                                hora: h.hora,
                              })
                              if (!activo && !falloConfirmacion?.requiereActualizarHorarios) establecerFalloConfirmacion(null)
                            }}
                          >
                            {h.hora}
                          </button>
                        )
                      })}
                    </div>
                  </section>
                ))}
              </section>
            )}

            {seleccion && (
              <section className="promotor-section-card">
                <div className="promotor-section-heading">
                  <span>Paso 5</span>
                  <h2>Confirmar cita</h2>
                </div>

                <p>
                  Médico: {seleccion.nombreDoctor}
                </p>
                <p>
                  Fecha: {fecha} — {seleccion.hora}
                </p>
                <p>
                  Sede: {
                    sedes.find(
                      (s) => s.id_sede === idSede
                    )?.nombre
                  }
                </p>

                <p>
                  Especialidad: {
                    especialidades.find(
                      (e) =>
                        e.id_especialidad === idEspecialidad
                    )?.nombre
                  }
                </p>

                <p>
                  Consulta N.º {idConsulta}
                </p>

                {citaActual && (
                  <label>
                    Motivo de la reprogramación (opcional)
                    <input value={motivo} maxLength={250} disabled={cargando}
                      onChange={e => setMotivo(e.target.value)} />
                  </label>
                )}

                {falloConfirmacion && (
                  <p id="error-cita-promotor" className="aviso-error" role="alert" tabIndex={-1}>
                    {falloConfirmacion.mensaje}
                  </p>
                )}

                <button
                  className="promotor-primary-button large"
                  disabled={cargando}
                  onClick={falloConfirmacion?.requiereActualizarHorarios ? buscarHorarios : confirmarCita}
                >
                  <CalendarPlus size={17} />
                  {cargando
                    ? 'Procesando…'
                    : falloConfirmacion?.requiereActualizarHorarios
                      ? 'Actualizar horarios'
                      : citaActual ? 'Confirmar reprogramación' : 'Confirmar agendamiento'}
                </button>
              </section>
            )}
          </>
        )}
      </div>
    </PromotorLayout>
  )
}

export default PromotorAgendamientoPage
