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
  }

  async function buscarCliente() {
    setError('')
    setCliente(null)
    limpiarHorarios()

    if (!/^\d{8}$/.test(dni)) {
      setError('Ingresa un DNI válido.')
      return
    }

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
    setError('')
    limpiarHorarios()

    if (
      !consulta ||
      !idSede ||
      !idEspecialidad ||
      !fecha
    ) {
      setError(
        'Completa todos los datos del agendamiento.'
      )
      return
    }

    if (
      fecha < fechaLima() ||
      fecha > consulta.fecha_vencimiento.slice(0, 10)
    ) {
      setError(
        'La fecha debe estar dentro de la vigencia de la consulta.'
      )
      return
    }

    setCargando(true)

    try {
      const disponibles = await promotorService.obtenerDisponibilidad(
        idSede, idEspecialidad, fecha,
      )
      setDoctores(citaActual
        ? disponibles.filter(doctor => doctor.idDoctor === citaActual.id_doctor)
        : disponibles)

      setBusquedaRealizada(true)
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo obtener la disponibilidad.'
      )
    } finally {
      setCargando(false)
    }
  }

  async function confirmarCita() {
    if (!seleccion || !consulta || cargando) return

    setError('')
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
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo registrar la cita.'
      )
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

            <h1>Cita agendada</h1>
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
            onSubmit={(e) => {
              e.preventDefault()
              void buscarCliente()
            }}
          >
            <input
              value={dni}
              maxLength={8}
              inputMode="numeric"
              placeholder="DNI del cliente"
              aria-label="DNI del cliente"
              disabled={cargando}
              onChange={(e) => {
                setDni(
                  e.target.value.replace(/\D/g, '')
                )
                setCliente(null)
                setIdConsulta(0)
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
                <label>
                  Sede

                  <select
                    value={idSede}
                    disabled={cargando || Boolean(citaActual)}
                    onChange={(e) => {
                      setIdSede(Number(e.target.value))
                      setIdEspecialidad(0)
                      setEspecialidades([])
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
                </label>

                <label>
                  Especialidad

                  <select
                    value={idEspecialidad}
                    disabled={!idSede || cargando || Boolean(citaActual)}
                    onChange={(e) => {
                      setIdEspecialidad(
                        Number(e.target.value)
                      )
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
                </label>

                <label>
                  Fecha de atención

                  <input
                    type="date"
                    value={fecha}
                    min={fechaLima()}
                    max={
                      consulta.fecha_vencimiento.slice(0, 10)
                    }
                    disabled={cargando}
                    onChange={(e) => {
                      setFecha(e.target.value)
                      limpiarHorarios()
                    }}
                  />
                </label>
              </div>

              <button
                className="promotor-primary-button"
                disabled={
                  cargando ||
                  !idSede ||
                  !idEspecialidad
                }
                onClick={buscarHorarios}
              >
                <Search size={17} />
                Buscar horarios
              </button>
            </section>

            {busquedaRealizada && (
              <section className="promotor-section-card">
                <div className="promotor-section-heading">
                  <span>Paso 4</span>
                  <h2>Horarios disponibles</h2>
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
                            onClick={() =>
                              setSeleccion({
                                idDoctor: doctor.idDoctor,
                                nombreDoctor:
                                  doctor.nombreDoctor,
                                fechaInicio: h.fechaInicio,
                                hora: h.hora,
                              })
                            }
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
                <button
                  className="promotor-primary-button large"
                  disabled={cargando}
                  onClick={confirmarCita}
                >
                  <CalendarPlus size={17} />
                  {cargando
                    ? 'Registrando...'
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