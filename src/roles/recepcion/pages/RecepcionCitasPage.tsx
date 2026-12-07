import { useHoraActual } from '../../../ui/useHoraActual'
import DialogoModal from '../../../ui/DialogoModal'
import { useEffect, useState } from 'react'
import {
  CalendarDays, Clock3, Eye, MapPin, Search,
  UserRound, X, Plus, CalendarClock, XCircle,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'

import RecepcionLayout from '../components/RecepcionLayout'
import { recepcionService } from '../../../services/recepcionService'
import type {
  CitaRecepcion, CausaCambio, ResultadoClienteRecepcion,
} from '../../../services/recepcionService'
import type {
  Sede, Especialidad, DoctorDisponible, HorarioDisponible,
} from '../../../services/promotorService'
import {
  fechaActualLima, formatearFecha, formatearHora,
} from '../../../services/clienteService'

import '../styles/RecepcionPages.css'

const ESTADOS: Record<string, string> = {
  AGENDADA: 'Agendada',
  ATENDIDA: 'Atendida',
  CANCELADA: 'Cancelada',
  NO_ASISTIO: 'No asistió',
}

type Modo = 'agendar' | 'reprogramar' | 'cancelar'

function paciente(cita: CitaRecepcion) {
  return cita.consulta?.compra?.cliente?.usuario
}

function nombrePaciente(cita: CitaRecepcion) {
  const usuario = paciente(cita)
  return usuario
    ? `${usuario.nombres} ${usuario.apellidos}`
    : 'Paciente no disponible'
}

function nombreDoctor(cita: CitaRecepcion) {
  const usuario = cita.doctor?.usuario
  return usuario
    ? `${usuario.nombres} ${usuario.apellidos}`
    : 'Médico no disponible'
}

function RecepcionCitasPage() {
  const horaActual = useHoraActual()
  const [params] = useSearchParams()

  const [citas, setCitas] = useState<CitaRecepcion[]>([])
  const [sedes, setSedes] = useState<Sede[]>([])
  const [fechaAgenda, setFechaAgenda] = useState(fechaActualLima)
  const [filtroSede, setFiltroSede] = useState(0)
  const [filtroEstado, setFiltroEstado] = useState('TODOS')
  const [busqueda, setBusqueda] = useState('')
  const [revision, setRevision] = useState(0)

  const [detalle, setDetalle] = useState<CitaRecepcion | null>(null)
  const [modo, setModo] = useState<Modo | null>(
    params.get('modo') === 'agendar' ? 'agendar' : null
  )

  const [dni, setDni] = useState(params.get('dni') ?? '')
  const [cliente, setCliente] = useState<ResultadoClienteRecepcion | null>(null)
  const [idConsulta, setIdConsulta] = useState(Number(params.get('consulta')) || 0)
  const [idSede, setIdSede] = useState(0)
  const [idEspecialidad, setIdEspecialidad] = useState(0)
  const [especialidades, setEspecialidades] = useState<Especialidad[]>([])
  const [fecha, setFecha] = useState(fechaActualLima)
  const [doctores, setDoctores] = useState<DoctorDisponible[]>([])

  const [seleccion, setSeleccion] = useState<{
    doctor: DoctorDisponible
    horario: HorarioDisponible
  } | null>(null)

  const [causa, setCausa] = useState<CausaCambio>('CLIENTE')
  const [motivo, setMotivo] = useState('')
  const [busquedaRealizada, setBusquedaRealizada] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [procesando, setProcesando] = useState(false)
  const [error, setError] = useState('')
  const [errorModal, setErrorModal] = useState('')
  const [mensaje, setMensaje] = useState('')

  function prepararCarga() {
    setCargando(true)
    setError('')
    setCitas([])
  }

  function recargar() {
    prepararCarga()
    setRevision(actual => actual + 1)
  }

  function cambiarFechaAgenda(nuevaFecha: string) {
    if (!nuevaFecha || nuevaFecha === fechaAgenda) return
    prepararCarga()
    setFechaAgenda(nuevaFecha)
  }

  function cambiarFiltroSede(nuevaSede: number) {
    if (nuevaSede === filtroSede) return
    prepararCarga()
    setFiltroSede(nuevaSede)
  }

  useEffect(() => {
    let vigente = true

    recepcionService.listarSedes()
      .then(datos => {
        if (vigente) setSedes(datos)
      })
      .catch(e => {
        if (vigente) setError(e.message)
      })

    return () => { vigente = false }
  }, [])

  useEffect(() => {
    let vigente = true

    recepcionService.listarCitas(fechaAgenda, filtroSede)
      .then(datos => {
        if (vigente) setCitas(datos)
      })
      .catch(e => {
        if (vigente) setError(e.message)
      })
      .finally(() => {
        if (vigente) setCargando(false)
      })

    return () => { vigente = false }
  }, [fechaAgenda, filtroSede, revision])

  useEffect(() => {
    if (!idSede || !modo || modo === 'cancelar') return

    let vigente = true

    recepcionService.listarEspecialidades(idSede)
      .then(datos => {
        if (!vigente) return

        setEspecialidades(datos)

        if (modo === 'reprogramar' && detalle) {
          const encontrada = datos.find(
            e => e.nombre === detalle.doctor?.especialidad?.nombre
          )
          setIdEspecialidad(encontrada?.id_especialidad ?? 0)
        }
      })
      .catch(e => {
        if (vigente) setErrorModal(e.message)
      })

    return () => { vigente = false }
  }, [idSede, modo, detalle])

  const consulta = cliente?.consultas.find(
    c => c.id_consulta === idConsulta
  )

  const gestionable = (cita: CitaRecepcion, instante = horaActual) =>
    cita.estado === 'AGENDADA' &&
    new Date(cita.fecha_inicio).getTime() > instante

  function limpiarHorarios() {
    setDoctores([])
    setSeleccion(null)
    setBusquedaRealizada(false)
    setErrorModal('')
  }

  function cerrarModal() {
    if (procesando) return

    setModo(null)
    setDetalle(null)
    setCliente(null)
    setErrorModal('')
    setMotivo('')
    limpiarHorarios()
  }

  function nuevaCita() {
    setDetalle(null)
    setCliente(null)
    setDni('')
    setIdConsulta(0)
    setIdSede(0)
    setIdEspecialidad(0)
    setEspecialidades([])
    setFecha(fechaActualLima())
    limpiarHorarios()
    setModo('agendar')
  }

  async function buscarCliente() {
    if (procesando) return

    setErrorModal('')
    setCliente(null)
    limpiarHorarios()

    if (!/^\d{8}$/.test(dni.trim())) {
      setErrorModal('Ingresa un DNI válido de ocho dígitos.')
      return
    }

    setProcesando(true)

    try {
      const datos = await recepcionService.buscarCliente(dni.trim())
      setCliente(datos)

      const disponibles = datos.consultas.filter(
        c => c.estado_consulta === 'DISPONIBLE'
      )

      setIdConsulta(actual =>
        disponibles.some(c => c.id_consulta === actual)
          ? actual
          : disponibles[0]?.id_consulta ?? 0
      )
    } catch (e) {
      setErrorModal(e instanceof Error ? e.message : 'No se pudo buscar al cliente.')
    } finally {
      setProcesando(false)
    }
  }

  async function abrirCambio(cita: CitaRecepcion, accion: Modo) {
    if (!gestionable(cita, Date.now()) || procesando) return

    setDetalle(cita)
    setCliente(null)
    setCausa('CLIENTE')
    setMotivo('')
    setIdConsulta(cita.id_consulta)
    setIdSede(cita.id_sede)
    setIdEspecialidad(0)
    setEspecialidades([])
    setFecha(fechaActualLima())
    limpiarHorarios()
    setModo(accion)

    if (accion === 'cancelar') return

    const documento = paciente(cita)?.dni

    if (!documento) {
      setErrorModal('No se pudo identificar al paciente.')
      return
    }

    setProcesando(true)

    try {
      setCliente(await recepcionService.buscarCliente(documento))
    } catch (e) {
      setErrorModal(e instanceof Error ? e.message : 'No se pudo consultar la vigencia.')
    } finally {
      setProcesando(false)
    }
  }

  async function buscarHorarios() {
    if (procesando) return

    limpiarHorarios()

    if (!consulta || !idSede || !idEspecialidad || !fecha) {
      setErrorModal('Completa los datos de la consulta y del horario.')
      return
    }

    if (
      fecha < fechaActualLima() ||
      fecha > consulta.fecha_vencimiento.slice(0, 10)
    ) {
      setErrorModal('Selecciona una fecha dentro de la vigencia de la consulta.')
      return
    }

    if (
      modo === 'reprogramar' &&
      causa !== 'CLINICA' &&
      consulta.reprogramaciones_restantes <= 0
    ) {
      setErrorModal('El cliente alcanzó su límite de reprogramaciones.')
      return
    }

    setProcesando(true)

    try {
      const datos = await recepcionService.obtenerDisponibilidad(
        idSede, idEspecialidad, fecha
      )

      setDoctores(
        modo === 'reprogramar' && detalle
          ? datos.filter(d => d.idDoctor === detalle.id_doctor)
          : datos
      )

      setBusquedaRealizada(true)
    } catch (e) {
      setErrorModal(e instanceof Error ? e.message : 'No se pudo consultar la disponibilidad.')
    } finally {
      setProcesando(false)
    }
  }

  async function confirmarOperacion() {
    if (procesando || !modo) return

    if (modo !== 'cancelar' && (!seleccion || !consulta)) {
      setErrorModal('Selecciona una consulta y un horario.')
      return
    }

    if (modo !== 'agendar' && (!detalle || !gestionable(detalle, Date.now()))) {
      setErrorModal('La cita ya no puede modificarse.')
      return
    }

    if (modo !== 'agendar' && !motivo.trim()) {
      setErrorModal('Registra el motivo de la modificación.')
      return
    }

    if (
      modo === 'reprogramar' &&
      causa !== 'CLINICA' &&
      (consulta?.reprogramaciones_restantes ?? 0) <= 0
    ) {
      setErrorModal('No quedan reprogramaciones disponibles.')
      return
    }

    setProcesando(true)
    setErrorModal('')
    setMensaje('')

    try {
      const resultado =
        modo === 'cancelar'
          ? await recepcionService.cancelar(
              detalle!.id_cita, causa, motivo
            )
          : modo === 'reprogramar'
            ? await recepcionService.reprogramar(
                detalle!.id_cita,
                seleccion!.horario.fechaInicio,
                causa,
                motivo
              )
            : await recepcionService.agendar(
                idConsulta,
                seleccion!.doctor.idDoctor,
                seleccion!.horario.fechaInicio
              )

      if (!resultado.exito) {
        throw new Error(resultado.mensaje ?? 'No se pudo completar la operación.')
      }

      setMensaje(
        modo === 'cancelar'
          ? 'Cita cancelada correctamente.'
          : modo === 'reprogramar'
            ? 'Cita reprogramada correctamente.'
            : `Cita #${resultado.id_cita ?? ''} agendada correctamente.`
      )

      if (modo !== 'cancelar') {
        setFechaAgenda(fecha)
        setFiltroSede(idSede)
      }

      setFiltroEstado('TODOS')
      setBusqueda('')
      recargar()
      setModo(null)
      setDetalle(null)
      setCliente(null)
      setSeleccion(null)
    } catch (e) {
      setErrorModal(e instanceof Error ? e.message : 'No se pudo registrar la operación.')
    } finally {
      setProcesando(false)
    }
  }

  const citasFiltradas = citas.filter(cita => {
    const texto = [
      paciente(cita)?.dni,
      nombrePaciente(cita),
      nombreDoctor(cita),
      cita.id_consulta,
      cita.doctor?.especialidad?.nombre,
    ].join(' ').toLowerCase()

    return (
      texto.includes(busqueda.trim().toLowerCase()) &&
      (filtroEstado === 'TODOS' || cita.estado === filtroEstado)
    )
  }).sort((a, b) =>
    new Date(a.fecha_inicio).getTime() -
    new Date(b.fecha_inicio).getTime()
  )

  return (
    <RecepcionLayout>
      <div className="recepcion-page">

        <section className="recepcion-heading">
          <div>
            <span>Gestión de citas</span>
            <h1>Citas médicas</h1>
            <p>Consulta la agenda médica y gestiona las citas de los clientes de MiDoc.</p>
          </div>
          <div className="recepcion-heading-icon">
            <CalendarDays size={27} />
          </div>
        </section>

        <section className="recepcion-section-card">
          <div className="recepcion-consultas-toolbar">

            <div className="recepcion-list-search">
              <Search size={17} />
              <input
                placeholder="Buscar por DNI, cliente, doctor o consulta..."
                aria-label="Buscar cita"
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
              />
            </div>

            <div className="recepcion-filter-group">
              <input type="date" aria-label="Fecha de agenda"
                value={fechaAgenda}
                onChange={e => {
                  cambiarFechaAgenda(e.target.value)
                }} />

              <select aria-label="Sede" value={filtroSede}
                onChange={e => cambiarFiltroSede(Number(e.target.value))}>
                <option value={0}>Todas las sedes</option>
                {sedes.map(s => (
                  <option key={s.id_sede} value={s.id_sede}>{s.nombre}</option>
                ))}
              </select>

              <select aria-label="Estado" value={filtroEstado}
                onChange={e => setFiltroEstado(e.target.value)}>
                <option value="TODOS">Todos los estados</option>
                {Object.entries(ESTADOS).map(([valor, texto]) => (
                  <option key={valor} value={valor}>{texto}</option>
                ))}
              </select>
            </div>

            <button type="button" className="recepcion-primary-small"
              onClick={nuevaCita}>
              <Plus size={17} /> Agendar cita
            </button>
          </div>

          {error && <p role="alert">{error}</p>}
          {mensaje && <p role="status">{mensaje}</p>}

          <div className="recepcion-table-wrapper">
            <table className="recepcion-table">
              <thead>
                <tr>
                  <th>Fecha / Hora</th>
                  <th>DNI</th>
                  <th>Cliente</th>
                  <th>Especialidad</th>
                  <th>Doctor</th>
                  <th>Sede</th>
                  <th>Estado</th>
                  <th>Acción</th>
                </tr>
              </thead>

              <tbody>
                {citasFiltradas.map(cita => (
                  <tr key={cita.id_cita}>
                    <td>
                      <div className="recepcion-date-cell">
                        <CalendarDays size={14} />
                        <span>
                          <strong>{formatearFecha(cita.fecha_inicio)}</strong>
                          {formatearHora(cita.fecha_inicio)}
                        </span>
                      </div>
                    </td>

                    <td><strong>{paciente(cita)?.dni ?? '—'}</strong></td>
                    <td>{nombrePaciente(cita)}</td>
                    <td>{cita.doctor?.especialidad?.nombre ?? '—'}</td>
                    <td>{nombreDoctor(cita)}</td>

                    <td>
                      <div className="recepcion-sede-cell">
                        <MapPin size={13} />
                        {cita.sede?.nombre ?? '—'}
                      </div>
                    </td>

                    <td>
                      <span className={`recepcion-cita-status ${cita.estado.toLowerCase()}`}>
                        {ESTADOS[cita.estado] ?? cita.estado}
                      </span>
                    </td>

                    <td>
                      <button type="button" className="recepcion-icon-button"
                        title="Ver detalle" aria-label={`Ver cita ${cita.id_cita}`}
                        onClick={() => {
                          setModo(null)
                          setDetalle(cita)
                        }}>
                        <Eye size={15} />
                      </button>
                    </td>
                  </tr>
                ))}

                {citasFiltradas.length === 0 && (
                  <tr>
                    <td colSpan={8}>
                      <div className="recepcion-empty">
                        <Search size={25} />
                        <strong>
                          {cargando ? 'Cargando agenda...' : 'No encontramos citas'}
                        </strong>
                        <span>Cambia la fecha o los filtros.</span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {detalle && !modo && (
          <DialogoModal
            className="recepcion-modal"
            tituloId="detalle-cita"
            alCerrar={cerrarModal}
          >

              <div className="recepcion-modal-heading">
                <div>
                  <span>Detalle de cita</span>
                  <h2 id="detalle-cita">{nombrePaciente(detalle)}</h2>
                  <p>Consulta #{detalle.id_consulta}</p>
                </div>
                <button type="button" aria-label="Cerrar" onClick={cerrarModal}>
                  <X size={19} />
                </button>
              </div>

              <div className="recepcion-cita-patient">
                <div className="recepcion-patient-avatar">
                  <UserRound size={22} />
                </div>
                <div>
                  <span>Paciente</span>
                  <strong>{nombrePaciente(detalle)}</strong>
                  <p>DNI {paciente(detalle)?.dni ?? 'No disponible'}</p>
                </div>
              </div>

              <div className="recepcion-detail-grid">
                {[
                  ['Cita', `#${detalle.id_cita}`],
                  ['Especialidad', detalle.doctor?.especialidad?.nombre],
                  ['Doctor', nombreDoctor(detalle)],
                  ['Sede', detalle.sede?.nombre],
                  ['Fecha', formatearFecha(detalle.fecha_inicio)],
                  ['Hora', formatearHora(detalle.fecha_inicio)],
                  ['Duración', `${detalle.duracion_minutos} minutos`],
                  ['Estado', ESTADOS[detalle.estado]],
                  ['Pago', detalle.consulta?.estado_pago],
                ].map(([etiqueta, valor]) => (
                  <div key={etiqueta}>
                    <span>{etiqueta}</span>
                    <strong>{valor ?? 'No disponible'}</strong>
                  </div>
                ))}
              </div>

              {gestionable(detalle) && (
                <>
                  <div className="recepcion-cita-note">
                    <Clock3 size={17} />
                    <div>
                      <strong>Cita actualmente programada</strong>
                      <p>Los cambios originados por la clínica no consumen las dos reprogramaciones del cliente.</p>
                    </div>
                  </div>

                  <div className="recepcion-modal-actions">
                    <button type="button" className="recepcion-secondary-button"
                      onClick={() => void abrirCambio(detalle, 'cancelar')}>
                      <XCircle size={16} /> Cancelar cita
                    </button>

                    <button type="button" className="recepcion-modal-primary"
                      onClick={() => void abrirCambio(detalle, 'reprogramar')}>
                      <CalendarClock size={16} /> Reprogramar
                    </button>
                  </div>
                </>
              )}
          </DialogoModal>
        )}

        {modo && (
          <DialogoModal
            className="recepcion-modal large"
            tituloId="operacion-cita"
            alCerrar={cerrarModal}
            ocupado={procesando}
          >

              <div className="recepcion-modal-heading">
                <div>
                  <span>Gestión de citas</span>
                  <h2 id="operacion-cita">
                    {modo === 'agendar' ? 'Agendar cita'
                      : modo === 'reprogramar' ? 'Reprogramar cita'
                      : 'Cancelar cita'}
                  </h2>
                  {detalle && <p>Cita #{detalle.id_cita} — {nombrePaciente(detalle)}</p>}
                </div>
                <button type="button" aria-label="Cerrar"
                  disabled={procesando} onClick={cerrarModal}>
                  <X size={19} />
                </button>
              </div>

              {errorModal && <p role="alert">{errorModal}</p>}

              {modo === 'agendar' && (
                <>
                  <form className="recepcion-list-toolbar" onSubmit={e => {
                    e.preventDefault()
                    void buscarCliente()
                  }}>
                    <div className="recepcion-list-search">
                      <Search size={17} />
                      <input inputMode="numeric" maxLength={8}
                        aria-label="DNI del cliente"
                        placeholder="DNI del cliente"
                        value={dni} disabled={procesando}
                        onChange={e => {
                          setDni(e.target.value.replace(/\D/g, '').slice(0, 8))
                          setCliente(null)
                          setIdConsulta(0)
                          limpiarHorarios()
                        }} />
                    </div>

                    <button type="submit" className="recepcion-primary-small"
                      disabled={procesando || dni.length !== 8}>
                      Buscar cliente
                    </button>
                  </form>

                  {cliente && (
                    <div className="recepcion-detail-grid">
                      <div>
                        <span>Cliente</span>
                        <strong>
                          {cliente.cliente.usuario.nombres}{' '}
                          {cliente.cliente.usuario.apellidos}
                        </strong>
                      </div>

                      <label>
                        Consulta disponible
                        <select value={idConsulta} disabled={procesando}
                          onChange={e => {
                            setIdConsulta(Number(e.target.value))
                            limpiarHorarios()
                          }}>
                          <option value={0}>Seleccionar consulta</option>
                          {cliente.consultas
                            .filter(c => c.estado_consulta === 'DISPONIBLE')
                            .map(c => (
                              <option key={c.id_consulta} value={c.id_consulta}>
                                #{c.id_consulta} — S/ {Number(c.precio).toFixed(2)} — {c.estado_pago}
                              </option>
                            ))}
                        </select>
                      </label>
                    </div>
                  )}
                </>
              )}

              {modo !== 'agendar' && (
                <div className="recepcion-detail-grid">
                  <label>
                    Causa del cambio
                    <select value={causa} disabled={procesando}
                      onChange={e => {
                        setCausa(e.target.value as CausaCambio)
                        limpiarHorarios()
                      }}>
                      <option value="CLIENTE">Solicitud del cliente</option>
                      <option value="CLINICA">Motivo de la clínica</option>
                      <option value="PERSONAL">Motivo del personal</option>
                    </select>
                  </label>

                  <label>
                    Motivo
                    <textarea value={motivo} maxLength={250}
                      disabled={procesando}
                      placeholder="Describe el motivo del cambio"
                      onChange={e => setMotivo(e.target.value)} />
                  </label>
                </div>
              )}

              {modo === 'cancelar' ? (
                <div className="recepcion-cita-note">
                  <Clock3 size={17} />
                  <div>
                    <strong>Confirmación de cancelación</strong>
                    <p>Se liberará el horario y se actualizará el estado de la consulta según su vigencia.</p>
                  </div>
                </div>
              ) : consulta && (
                <>
                  <div className="recepcion-detail-grid">
                    <div>
                      <span>Vigencia hasta</span>
                      <strong>{formatearFecha(consulta.fecha_vencimiento)}</strong>
                    </div>
                    <div>
                      <span>Estado de pago</span>
                      <strong>{consulta.estado_pago}</strong>
                    </div>
                    <div>
                      <span>Reprogramaciones restantes</span>
                      <strong>{consulta.reprogramaciones_restantes} de 2</strong>
                    </div>
                  </div>

                  {consulta.estado_pago === 'PENDIENTE' && (
                    <div className="recepcion-payment-warning">
                      Se permite reservar, pero el pago debe completarse antes de la atención.
                    </div>
                  )}

                  <div className="recepcion-detail-grid">
                    <label>
                      Sede
                      <select value={idSede}
                        disabled={procesando || modo === 'reprogramar'}
                        onChange={e => {
                          setIdSede(Number(e.target.value))
                          setIdEspecialidad(0)
                          setEspecialidades([])
                          limpiarHorarios()
                        }}>
                        <option value={0}>Seleccionar sede</option>
                        {sedes.map(s => (
                          <option key={s.id_sede} value={s.id_sede}>{s.nombre}</option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Especialidad
                      <select value={idEspecialidad}
                        disabled={!idSede || procesando || modo === 'reprogramar'}
                        onChange={e => {
                          setIdEspecialidad(Number(e.target.value))
                          limpiarHorarios()
                        }}>
                        <option value={0}>Seleccionar especialidad</option>
                        {especialidades.map(e => (
                          <option key={e.id_especialidad} value={e.id_especialidad}>
                            {e.nombre}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Fecha de atención
                      <input type="date" value={fecha}
                        min={fechaActualLima()}
                        max={consulta.fecha_vencimiento.slice(0, 10)}
                        disabled={procesando}
                        onChange={e => {
                          setFecha(e.target.value)
                          limpiarHorarios()
                        }} />
                    </label>
                  </div>

                  <button type="button" className="recepcion-primary-small"
                    disabled={procesando || !idSede || !idEspecialidad}
                    onClick={buscarHorarios}>
                    <Search size={16} /> Buscar horarios
                  </button>

                  {busquedaRealizada && (
                    <div className="recepcion-consulta-list">
                      {doctores.every(d => d.horarios.length === 0) && (
                        <div className="recepcion-empty compact">
                          No hay horarios disponibles para esta fecha.
                        </div>
                      )}

                      {doctores.map(doctor => (
                        <article className="recepcion-consulta-item" key={doctor.idDoctor}>
                          <div>
                            <strong>{doctor.nombreDoctor}</strong>
                            <span>{doctor.especialidad}</span>
                          </div>

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                            {doctor.horarios.map(horario => {
                              const activo =
                                seleccion?.doctor.idDoctor === doctor.idDoctor &&
                                seleccion.horario.fechaInicio === horario.fechaInicio

                              return (
                                <button type="button" key={horario.fechaInicio}
                                  aria-pressed={activo} disabled={procesando}
                                  className={activo
                                    ? 'recepcion-modal-primary'
                                    : 'recepcion-secondary-button'}
                                  onClick={() => setSeleccion({ doctor, horario })}>
                                  {formatearHora(horario.fechaInicio)}
                                </button>
                              )
                            })}
                          </div>
                        </article>
                      ))}
                    </div>
                  )}

                  {seleccion && (
                    <div className="recepcion-cita-note">
                      <CalendarDays size={18} />
                      <div>
                        <strong>Horario seleccionado</strong>
                        <p>{seleccion.doctor.nombreDoctor}</p>
                        <p>
                          {formatearFecha(seleccion.horario.fechaInicio)}
                          {' — '}
                          {formatearHora(seleccion.horario.fechaInicio)}
                        </p>
                      </div>
                    </div>
                  )}
                </>
              )}

              <div className="recepcion-modal-actions">
                <button type="button" className="recepcion-secondary-button"
                  disabled={procesando} onClick={cerrarModal}>
                  Volver
                </button>

                <button type="button" className="recepcion-modal-primary"
                  disabled={procesando ||
                    (modo !== 'cancelar' && !seleccion) ||
                    (modo !== 'agendar' && !motivo.trim())}
                  onClick={confirmarOperacion}>
                  {procesando ? 'Procesando...'
                    : modo === 'cancelar' ? 'Confirmar cancelación'
                    : modo === 'reprogramar' ? 'Confirmar reprogramación'
                    : 'Confirmar cita'}
                </button>
              </div>
          </DialogoModal>
        )}

      </div>
    </RecepcionLayout>
  )
}

export default RecepcionCitasPage