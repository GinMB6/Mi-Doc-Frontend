import DialogoModal from '../../../ui/DialogoModal'
import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { FormEvent } from 'react'
import {
  CheckCircle2, Eye, Search, UserCog,
  UserRound, X, XCircle, Mail, Plus,
  CalendarDays, ShieldCheck,
} from 'lucide-react'

import AdministradorLayout from '../components/AdministradorLayout'
import { ApiError, obtenerSesion, apiGet } from '../../../services/api'
import type { Rol } from '../../../services/api'
import { fechaActualLima } from '../../../services/clienteService'
import ErrorCampo from '../../../ui/ErrorCampo'
import { enfocarElemento, useErroresCampos } from '../../../ui/useErroresCampos'

import {
  administradorService as servicio,
  NOMBRES_ROLES,
  DIAS_SEMANA,
} from '../../../services/administradorService'

import type {
  UsuarioAdministrador,
  DoctorAdministrador,
  HorarioAdministrador,
  EspecialidadAdministrador,
  SedeAdministrador,
  DatosPersonal,
  DatosHorario,
} from '../../../services/administradorService'

import '../styles/AdministradorPages.css'

const PERSONAL_INICIAL: DatosPersonal = {
  dni: '',
  nombres: '',
  apellidos: '',
  correo: '',
  telefono: '',
  rol: 'RECEPCION',
}

function horarioInicial(): DatosHorario {
  return {
    idDoctor: 0,
    diaSemana: 1,
    horaInicio: '08:00',
    horaFin: '12:00',
    vigenciaDesde: fechaActualLima(),
    vigenciaHasta: fechaActualLima(),
    activo: true,
  }
}

type Modal = 'CREAR' | 'EDITAR' | 'DETALLE' | 'INVITAR' | 'HORARIO' | 'ESTADO' | null

function AdministradorUsuariosPage() {
  const [especialidades, setEspecialidades] = useState<EspecialidadAdministrador[]>([])
  const [sedes, setSedes] = useState<SedeAdministrador[]>([])

  const [seccion, setSeccion] = useState<'USUARIOS' | 'HORARIOS'>('USUARIOS')
  const [busqueda, setBusqueda] = useState('')
  const [filtroRol, setFiltroRol] = useState('TODOS')
  const [filtroEstado, setFiltroEstado] = useState('TODOS')
  const [filtroDoctor, setFiltroDoctor] = useState(0)

  const [modal, setModal] = useState<Modal>(null)
  const [seleccionado, setSeleccionado] = useState<UsuarioAdministrador | null>(null)
  const [personal, setPersonal] = useState<DatosPersonal>(PERSONAL_INICIAL)
  const [horario, setHorario] = useState<DatosHorario>(horarioInicial)
  const [idHorario, setIdHorario] = useState<number | null>(null)
  const [correoInvitacion, setCorreoInvitacion] = useState('')

  const [procesando, setProcesando] = useState(false)
  const [errorLocal, setError] = useState('')
  const [errorModal, setErrorModal] = useState('')
  const { errores, mostrarErrores, limpiarError, describirCampo } =
    useErroresCampos<'admin-personal-dni' | 'admin-personal-correo'>()
  const [mensaje, setMensaje] = useState('')
  const queryClient = useQueryClient()
  const idActual = obtenerSesion()?.usuario.idUsuario
  const perfil = sessionStorage.getItem('midoc_perfil_activo')
  const clave = ['midoc', idActual, perfil, 'admin']
  const qUsuarios = useQuery({
    queryKey: [...clave, 'usuarios'],
    queryFn: ({ signal }) => apiGet<UsuarioAdministrador[]>('/api/admin/usuarios', signal),
    enabled: Boolean(idActual),
  })
  const qDoctores = useQuery({
    queryKey: [...clave, 'doctores'],
    queryFn: ({ signal }) => apiGet<DoctorAdministrador[]>('/api/admin/doctores', signal),
    enabled: Boolean(idActual) && seccion === 'HORARIOS',
  })
  const qHorarios = useQuery({
    queryKey: [...clave, 'horarios'],
    queryFn: ({ signal }) => apiGet<HorarioAdministrador[]>('/api/admin/horarios', signal),
    enabled: Boolean(idActual) && seccion === 'HORARIOS',
  })
  const usuarios = qUsuarios.data ?? []
  const doctores = qDoctores.data ?? []
  const horarios = qHorarios.data ?? []
  const cargando = qUsuarios.isLoading || (seccion === 'HORARIOS' && (qDoctores.isLoading || qHorarios.isLoading))
  const error = errorLocal || qUsuarios.error?.message || (seccion === 'HORARIOS' ? qDoctores.error?.message || qHorarios.error?.message : '') || ''
  const datosDisponibles = seccion === 'USUARIOS' ? qUsuarios.data !== undefined : qDoctores.data !== undefined && qHorarios.data !== undefined

  function abrirModal(tipo: Modal) {
    setErrorModal('')
    setMensaje('')
    mostrarErrores({})
    setModal(tipo)
    if (modal) enfocarElemento('admin-modal-titulo')
  }

  function cerrarModal() {
    if (procesando) return
    setModal(null)
    setSeleccionado(null)
    setErrorModal('')
    mostrarErrores({})
  }

  function abrirDetalle(usuario: UsuarioAdministrador) {
    setSeleccionado(usuario)
    abrirModal('DETALLE')
  }

  async function abrirCreacion() {
    if (procesando) return
    setProcesando(true)
    setError('')
    try {
      const [e, s] = await Promise.all([
        queryClient.fetchQuery({ queryKey: [...clave, 'especialidades'], queryFn: ({ signal }) => apiGet<EspecialidadAdministrador[]>('/api/admin/especialidades', signal) }),
        queryClient.fetchQuery({ queryKey: [...clave, 'sedes'], queryFn: ({ signal }) => apiGet<SedeAdministrador[]>('/api/admin/sedes', signal) }),
      ])
      setEspecialidades(e)
      setSedes(s)
      setSeleccionado(null)
      setPersonal({ ...PERSONAL_INICIAL })
      abrirModal('CREAR')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el formulario.')
    } finally {
      setProcesando(false)
    }
  }

  function abrirEdicion(usuario: UsuarioAdministrador) {
    if (usuario.rol.nombre === 'CLIENTE') return

    setSeleccionado(usuario)
    setPersonal({
      dni: usuario.dni,
      nombres: usuario.nombres,
      apellidos: usuario.apellidos,
      correo: usuario.correo,
      telefono: usuario.telefono || '',
      rol: usuario.rol.nombre,
    })

    abrirModal('EDITAR')
  }

  function abrirInvitacion(usuario: UsuarioAdministrador) {
    setSeleccionado(usuario)
    setCorreoInvitacion(usuario.correo)
    abrirModal('INVITAR')
  }

  function abrirHorario(item?: HorarioAdministrador) {
    setIdHorario(item?.id_horario ?? null)

    setHorario(item ? {
      idDoctor: item.id_doctor,
      diaSemana: item.dia_semana,
      horaInicio: item.hora_inicio.slice(0, 5),
      horaFin: item.hora_fin.slice(0, 5),
      vigenciaDesde: item.vigencia_desde,
      vigenciaHasta: item.vigencia_hasta,
      activo: item.activo,
    } : {
      ...horarioInicial(),
      idDoctor: filtroDoctor,
    })

    abrirModal('HORARIO')
  }

  function identificarConflictoPersonal(error: unknown) {
    if (!(error instanceof ApiError) || ![409, 422].includes(error.status)) return false

    const mencionaDni = /\bdni\b/i.test(error.message)
    const mencionaCorreo = /\bcorreo\b/i.test(error.message)
    const otrosUsuarios = usuarios.filter(usuario => usuario.id_usuario !== seleccionado?.id_usuario)
    const permiteEditarCorreo = modal === 'CREAR' || !seleccionado?.cuenta_vinculada

    return mostrarErrores({
      'admin-personal-dni': modal === 'CREAR' && mencionaDni
        && (!mencionaCorreo || otrosUsuarios.some(usuario => usuario.dni === personal.dni))
        ? 'El DNI ya está registrado.'
        : undefined,
      'admin-personal-correo': permiteEditarCorreo && mencionaCorreo
        && (!mencionaDni || otrosUsuarios.some(usuario => (
          usuario.correo.toLowerCase() === personal.correo.trim().toLowerCase()
        )))
        ? 'El correo ya está registrado.'
        : undefined,
    })
  }

  async function ejecutar(
    operacion: () => Promise<unknown>,
    confirmacion: string
  ) {
    if (procesando) return

    setProcesando(true)
    setErrorModal('')
    setMensaje('')
    mostrarErrores({})

    try {
      await operacion()
      setModal(null)
      setSeleccionado(null)
      setMensaje(confirmacion)
    } catch (e) {
      if ((modal === 'CREAR' || modal === 'EDITAR') && identificarConflictoPersonal(e)) return
      setErrorModal(e instanceof Error ? e.message : 'No se pudo completar la operación.')
      enfocarElemento('error-modal-administrador')
    } finally {
      setProcesando(false)
    }
  }

  function guardarPersonal(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (modal === 'CREAR') {
      void ejecutar(
        () => servicio.crearPersonal(personal),
        'Trabajador registrado correctamente.'
      )
    }

    if (modal === 'EDITAR' && seleccionado) {
      const datos = {
        nombres: personal.nombres,
        apellidos: personal.apellidos,
        telefono: personal.telefono,
        correo: personal.correo,
      }

      const id = seleccionado.id_usuario

      void ejecutar(
        () => servicio.actualizarPersonal(id, datos),
        'Datos actualizados correctamente.'
      )
    }
  }

  function guardarHorario(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    void ejecutar(
      () => idHorario
        ? servicio.actualizarHorario(idHorario, horario)
        : servicio.crearHorario(horario),
      'Horario médico guardado correctamente.'
    )
  }

  function enviarInvitacion(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!seleccionado) return

    const id = seleccionado.id_usuario

    void ejecutar(
      () => servicio.invitarPersonal(id, correoInvitacion),
      'Invitación de activación enviada.'
    )
  }

  function cambiarEstado(usuario: UsuarioAdministrador) {
    const nuevoEstado = !usuario.activo

    void ejecutar(
      () => servicio.cambiarEstado(usuario.id_usuario, nuevoEstado),
      nuevoEstado ? 'Trabajador habilitado.' : 'Trabajador deshabilitado.'
    )
  }

  function nombreDoctor(id: number) {
    const doctor = doctores.find(d => d.id_doctor === id)

    return doctor
      ? `${doctor.usuario.nombres} ${doctor.usuario.apellidos}`
      : `Doctor #${id}`
  }

  const usuariosFiltrados = usuarios.filter(u => {
    const termino = busqueda.trim().toLowerCase()

    const coincide = `${u.dni} ${u.nombres} ${u.apellidos} ${u.correo}`
      .toLowerCase().includes(termino)

    return coincide &&
      (filtroRol === 'TODOS' || u.rol.nombre === filtroRol) &&
      (
        filtroEstado === 'TODOS' ||
        (filtroEstado === 'ACTIVOS' && u.activo) ||
        (filtroEstado === 'INACTIVOS' && !u.activo)
      )
  })

  const horariosFiltrados = horarios.filter(
    h => !filtroDoctor || h.id_doctor === filtroDoctor
  )

  const indicadores = [
    { titulo: 'Total usuarios', valor: usuarios.length, icono: UserRound },
    { titulo: 'Usuarios activos', valor: usuarios.filter(u => u.activo).length, icono: CheckCircle2 },
    { titulo: 'Usuarios inactivos', valor: usuarios.filter(u => !u.activo).length, icono: XCircle },
    { titulo: 'Cuentas vinculadas', valor: usuarios.filter(u => u.cuenta_vinculada).length, icono: ShieldCheck },
  ]

  return (
    <AdministradorLayout>
      <div className="admin-page">

        <header className="admin-heading">
          <div>
            <span>Gestión administrativa</span>
            <h1>Usuarios y roles</h1>
            <p>Administra trabajadores, cuentas y horarios médicos.</p>
          </div>

          <div className="admin-heading-icon">
            <UserCog size={22} />
          </div>
        </header>

        <section className="admin-summary-grid">
          {indicadores.map(item => {
            const Icono = item.icono

            return (
              <article key={item.titulo}>
                <div className="admin-summary-icon">
                  <Icono size={20} />
                </div>
                <div>
                  <span>{item.titulo}</span>
                  <strong>{!qUsuarios.data ? '—' : item.valor}</strong>
                </div>
              </article>
            )
          })}
        </section>

        <div className="admin-modal-actions" style={{ justifyContent: 'flex-start' }}>
          <button
            className={seccion === 'USUARIOS' ? 'admin-primary-button' : 'admin-secondary-button'}
            onClick={() => setSeccion('USUARIOS')}
          >
            <UserRound size={16} />
            Usuarios
          </button>

          <button
            className={seccion === 'HORARIOS' ? 'admin-primary-button' : 'admin-secondary-button'}
            onClick={() => setSeccion('HORARIOS')}
          >
            <CalendarDays size={16} />
            Horarios médicos
          </button>
        </div>

        {mensaje && <p role="status">{mensaje}</p>}
        {cargando && <p role="status">Cargando información...</p>}

        {error && (
          <section className="admin-section-card" role="alert">
            <p>{error}</p>
            <button
              className="admin-secondary-button"
              onClick={() => {
                setError('')
                void queryClient.invalidateQueries({ queryKey: clave })
              }}
            >
              Intentar nuevamente
            </button>
          </section>
        )}

        {datosDisponibles && seccion === 'USUARIOS' && (
          <section className="admin-section-card">

            <div className="admin-section-heading">
              <div>
                <span>Directorio</span>
                <h2>Usuarios registrados</h2>
              </div>

              <button className="admin-primary-button" onClick={abrirCreacion} aria-disabled={procesando}>
                <Plus size={15} />
                Nuevo trabajador
              </button>
            </div>

            <div className="admin-users-toolbar">
              <div className="admin-search">
                <Search size={15} />
                <input
                  value={busqueda}
                  onChange={e => setBusqueda(e.target.value)}
                  placeholder="Buscar por DNI, nombre o correo..."
                  aria-label="Buscar usuario"
                />
              </div>

              <div className="admin-filters">
                <select
                  className="admin-simple-select"
                  value={filtroRol}
                  onChange={e => setFiltroRol(e.target.value)}
                  aria-label="Filtrar por rol"
                >
                  <option value="TODOS">Todos los roles</option>
                  {Object.entries(NOMBRES_ROLES).map(([rol, nombre]) => (
                    <option key={rol} value={rol}>{nombre}</option>
                  ))}
                </select>

                <select
                  className="admin-simple-select"
                  value={filtroEstado}
                  onChange={e => setFiltroEstado(e.target.value)}
                  aria-label="Filtrar por estado"
                >
                  <option value="TODOS">Todos los estados</option>
                  <option value="ACTIVOS">Activos</option>
                  <option value="INACTIVOS">Inactivos</option>
                </select>
              </div>
            </div>

            <div className="admin-table-wrapper" role="region" aria-label="Usuarios registrados" tabIndex={0}>
              <table className="admin-table admin-tabla-usuarios">
                <thead>
                  <tr>
                    <th>DNI</th>
                    <th>Usuario</th>
                    <th>Correo</th>
                    <th>Rol</th>
                    <th>Estado</th>
                    <th>Cuenta de acceso</th>
                    <th>Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {usuariosFiltrados.map(u => (
                    <tr key={u.id_usuario}>
                      <td>{u.dni}</td>

                      <td>
                        <div className="admin-user-cell">
                          <div className="admin-user-avatar">
                            {u.nombres[0]}{u.apellidos[0]}
                          </div>
                          <div>
                            <strong>{u.nombres} {u.apellidos}</strong>
                            <span>{u.telefono || 'Sin teléfono'}</span>
                          </div>
                        </div>
                      </td>

                      <td>{u.correo}</td>

                      <td>
                        <span className={`admin-role-badge ${u.rol.nombre.toLowerCase()}`}>
                          {NOMBRES_ROLES[u.rol.nombre]}
                        </span>
                      </td>

                      <td>
                        <span className={`admin-state-badge ${u.activo ? 'active' : 'inactive'}`}>
                          {u.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>

                      <td>
                        {u.cuenta_vinculada ? 'Vinculada' : 'Sin vincular'}
                      </td>

                      <td>
                        <button
                          className="admin-ver-usuario"
                          aria-label={`Ver usuario ${u.nombres} ${u.apellidos}, DNI ${u.dni}`}
                          onClick={() => abrirDetalle(u)}
                        >
                          <Eye size={15} />
                          Ver
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {!usuariosFiltrados.length && (
              <div className="admin-empty">
                <UserRound size={28} />
                <strong>No se encontraron usuarios</strong>
              </div>
            )}

            <div className="admin-results-count">
              Mostrando {usuariosFiltrados.length} de {usuarios.length} usuarios
            </div>
          </section>
        )}

        {datosDisponibles && seccion === 'HORARIOS' && (
          <section className="admin-section-card">
            <div className="admin-section-heading">
              <div>
                <span>Disponibilidad médica</span>
                <h2>Horarios médicos</h2>
              </div>

              <button
                className="admin-primary-button"
                onClick={() => abrirHorario()}
              >
                <Plus size={15} />
                Nuevo horario
              </button>
            </div>

            <div className="admin-users-toolbar">
              <select
                className="admin-simple-select"
                value={filtroDoctor}
                onChange={e => setFiltroDoctor(Number(e.target.value))}
                aria-label="Filtrar por doctor"
              >
                <option value={0}>Todos los doctores</option>
                {doctores.map(d => (
                  <option key={d.id_doctor} value={d.id_doctor}>
                    {nombreDoctor(d.id_doctor)}
                  </option>
                ))}
              </select>
            </div>

            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Doctor</th>
                    <th>Día</th>
                    <th>Inicio</th>
                    <th>Fin</th>
                    <th>Vigencia</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {horariosFiltrados.map(h => (
                    <tr key={h.id_horario}>
                      <td>{nombreDoctor(h.id_doctor)}</td>
                      <td>{DIAS_SEMANA[h.dia_semana]}</td>
                      <td>{h.hora_inicio.slice(0, 5)}</td>
                      <td>{h.hora_fin.slice(0, 5)}</td>
                      <td>{h.vigencia_desde} — {h.vigencia_hasta}</td>
                      <td>
                        <span className={`admin-state-badge ${h.activo ? 'active' : 'inactive'}`}>
                          {h.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td>
                        <button
                          className="admin-secondary-button"
                          onClick={() => abrirHorario(h)}
                        >
                          Editar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {!horariosFiltrados.length && (
              <div className="admin-empty">
                <CalendarDays size={28} />
                <strong>No hay horarios registrados</strong>
              </div>
            )}
          </section>
        )}

        {modal && (
          <DialogoModal
            className="admin-modal"
            tituloId="admin-modal-titulo"
            alCerrar={cerrarModal}
            ocupado={procesando}
          >
              <div className="admin-modal-heading">
                <div>
                  <span>Administración MiDoc</span>
                  <h2 id="admin-modal-titulo" tabIndex={-1}>
                    {{
                      CREAR: 'Registrar trabajador',
                      EDITAR: 'Editar trabajador',
                      DETALLE: 'Detalle del usuario',
                      INVITAR: 'Invitar trabajador',
                      HORARIO: idHorario ? 'Editar horario' : 'Nuevo horario',
                      ESTADO: seleccionado?.activo ? 'Deshabilitar cuenta' : 'Habilitar cuenta',
                    }[modal]}
                  </h2>
                </div>

                <button
                  onClick={cerrarModal}
                  disabled={procesando}
                  aria-label="Cerrar"
                >
                  <X size={18} />
                </button>
              </div>

              {modal === 'DETALLE' && seleccionado && (
                <>
                  <div className="admin-user-detail-header">
                    <div className="admin-large-avatar">
                      {seleccionado.nombres[0]}{seleccionado.apellidos[0]}
                    </div>

                    <div>
                      <strong>
                        {seleccionado.nombres} {seleccionado.apellidos}
                      </strong>
                      <span>{NOMBRES_ROLES[seleccionado.rol.nombre]}</span>
                    </div>
                  </div>

                  <div className="admin-detail-grid">
                    {[
                      ['DNI', seleccionado.dni],
                      ['Correo', seleccionado.correo],
                      ['Teléfono', seleccionado.telefono || 'No registrado'],
                      ['Estado', seleccionado.activo ? 'Activo' : 'Inactivo'],
                      ['Cuenta Auth', seleccionado.cuenta_vinculada ? 'Vinculada' : 'Sin vincular'],
                      ['Registro', new Date(seleccionado.fecha_registro).toLocaleDateString('es-PE', { timeZone: 'America/Lima' })],
                    ].map(([campo, valor]) => (
                      <article key={campo}>
                        <span>{campo}</span>
                        <strong>{valor}</strong>
                      </article>
                    ))}
                  </div>

                  {seleccionado.rol.nombre !== 'CLIENTE' && (
                    <div className="admin-modal-actions">
                      <button
                        className="admin-secondary-button"
                        disabled={procesando}
                        onClick={() => abrirEdicion(seleccionado)}
                      >
                        Editar datos
                      </button>

                      {seleccionado.activo && !seleccionado.cuenta_vinculada && (
                        <button
                          className="admin-primary-button"
                          disabled={procesando}
                          onClick={() => abrirInvitacion(seleccionado)}
                        >
                          <Mail size={15} />
                          Enviar invitación
                        </button>
                      )}

                      {seleccionado.id_usuario !== idActual &&
                        (!seleccionado.activo ||
                          !['ADMINISTRADOR', 'DOCTOR'].includes(seleccionado.rol.nombre)) && (
                          <button
                            className="admin-secondary-button"
                            disabled={procesando}
                            onClick={() => abrirModal('ESTADO')}
                          >
                            {seleccionado.activo ? 'Deshabilitar' : 'Habilitar'}
                          </button>
                        )}
                    </div>
                  )}
                </>
              )}

              {modal === 'ESTADO' && seleccionado && (
                <div>
                  <p>
                    {seleccionado.activo ? 'Se bloqueará el acceso de ' : 'Se reactivará el acceso de '}
                    <strong>{seleccionado.nombres} {seleccionado.apellidos}</strong>.
                  </p>
                  <div className="admin-modal-actions">
                    <button type="button" className="admin-secondary-button"
                      disabled={procesando} onClick={() => abrirModal('DETALLE')}>
                      Volver al detalle
                    </button>
                    <button type="button" className="admin-primary-button"
                      disabled={procesando} onClick={() => cambiarEstado(seleccionado)}>
                      {procesando ? 'Guardando...' : 'Confirmar cambio'}
                    </button>
                  </div>
                </div>
              )}

              {(modal === 'CREAR' || modal === 'EDITAR') && (
                <form onSubmit={guardarPersonal}>
                  <fieldset className="admin-edit-panel" disabled={procesando}>
                    <div className="admin-edit-grid">

                      <div className="admin-campo">
                        <label htmlFor="admin-personal-dni">DNI</label>
                        <input
                          id="admin-personal-dni"
                          required
                          disabled={modal === 'EDITAR'}
                          inputMode="numeric"
                          maxLength={8}
                          pattern="[0-9]{8}"
                          value={personal.dni}
                          {...describirCampo('admin-personal-dni')}
                          onChange={e => {
                            setPersonal(anterior => ({ ...anterior, dni: e.target.value.replace(/\D/g, '') }))
                            limpiarError('admin-personal-dni')
                          }}
                        />
                        <ErrorCampo campo="admin-personal-dni" mensaje={errores['admin-personal-dni']} />
                      </div>

                      <label>
                        Rol
                        <select
                          disabled={modal === 'EDITAR'}
                          value={personal.rol}
                          onChange={e => setPersonal(p => ({
                            ...p,
                            rol: e.target.value as Exclude<Rol, 'CLIENTE'>,
                          }))}
                        >
                          {Object.entries(NOMBRES_ROLES)
                            .filter(([rol]) => rol !== 'CLIENTE')
                            .map(([rol, nombre]) => (
                              <option key={rol} value={rol}>{nombre}</option>
                            ))}
                        </select>
                      </label>

                      {(['nombres', 'apellidos', 'correo', 'telefono'] as const).map(campo => (
                        <div className="admin-campo" key={campo}>
                          <label htmlFor={`admin-personal-${campo}`}>
                            {campo === 'telefono' ? 'Teléfono' : campo.charAt(0).toUpperCase() + campo.slice(1)}
                          </label>
                          <input
                            id={`admin-personal-${campo}`}
                            required={campo !== 'telefono'}
                            type={campo === 'correo' ? 'email' : campo === 'telefono' ? 'tel' : 'text'}
                            disabled={campo === 'correo' && modal === 'EDITAR' && !!seleccionado?.cuenta_vinculada}
                            value={personal[campo] || ''}
                            {...(campo === 'correo' ? describirCampo('admin-personal-correo') : {})}
                            onChange={e => {
                              setPersonal(anterior => ({ ...anterior, [campo]: e.target.value }))
                              if (campo === 'correo') limpiarError('admin-personal-correo')
                            }}
                          />
                          {campo === 'correo' && (
                            <ErrorCampo campo="admin-personal-correo" mensaje={errores['admin-personal-correo']} />
                          )}
                        </div>
                      ))}

                      {modal === 'CREAR' && personal.rol === 'DOCTOR' && (
                        <>
                          <label>
                            Especialidad
                            <select
                              required
                              value={personal.idEspecialidad || ''}
                              onChange={e => setPersonal(p => ({
                                ...p, idEspecialidad: Number(e.target.value),
                              }))}
                            >
                              <option value="">Seleccionar</option>
                              {especialidades.filter(e => e.activa).map(e => (
                                <option key={e.id_especialidad} value={e.id_especialidad}>
                                  {e.nombre}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label>
                            Sede
                            <select
                              required
                              value={personal.idSede || ''}
                              onChange={e => setPersonal(p => ({
                                ...p, idSede: Number(e.target.value),
                              }))}
                            >
                              <option value="">Seleccionar</option>
                              {sedes.filter(s => s.activa).map(s => (
                                <option key={s.id_sede} value={s.id_sede}>
                                  {s.nombre}
                                </option>
                              ))}
                            </select>
                          </label>
                        </>
                      )}
                    </div>
                  </fieldset>

                  <div className="admin-modal-actions">
                    <button type="button" className="admin-secondary-button" onClick={cerrarModal} disabled={procesando}>
                      Cancelar
                    </button>
                    <button type="submit" className="admin-primary-button" disabled={procesando}>
                      {procesando ? 'Guardando...' : 'Guardar trabajador'}
                    </button>
                  </div>
                </form>
              )}

              {modal === 'INVITAR' && seleccionado && (
                <form onSubmit={enviarInvitacion}>
                  <p>
                    Se enviará un enlace de activación a
                    {' '}{seleccionado.nombres} {seleccionado.apellidos}.
                  </p>

                  <div className="admin-edit-panel">
                    <div className="admin-edit-grid">
                      <label>
                        Correo electrónico real
                        <input
                          required
                          type="email"
                          value={correoInvitacion}
                          disabled={procesando}
                          onChange={e => setCorreoInvitacion(e.target.value)}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="admin-warning-box">
                    <ShieldCheck size={20} />
                    <div>
                      <strong>Activación segura</strong>
                      <span>
                        El trabajador establecerá su propia contraseña.
                        No necesitas conocerla.
                      </span>
                    </div>
                  </div>

                  <div className="admin-modal-actions">
                    <button type="button" className="admin-secondary-button" onClick={cerrarModal} disabled={procesando}>
                      Cancelar
                    </button>
                    <button type="submit" className="admin-primary-button" disabled={procesando}>
                      <Mail size={15} />
                      {procesando ? 'Enviando...' : 'Enviar invitación'}
                    </button>
                  </div>
                </form>
              )}

              {modal === 'HORARIO' && (
                <form onSubmit={guardarHorario}>
                  <fieldset className="admin-edit-panel" disabled={procesando}>
                    <div className="admin-edit-grid">

                      <label>
                        Doctor
                        <select
                          required
                          disabled={idHorario !== null}
                          value={horario.idDoctor || ''}
                          onChange={e => setHorario(h => ({
                            ...h, idDoctor: Number(e.target.value),
                          }))}
                        >
                          <option value="">Seleccionar doctor</option>
                          {doctores
                            .filter(d => d.usuario.activo || d.id_doctor === horario.idDoctor)
                            .map(d => (
                              <option key={d.id_doctor} value={d.id_doctor}>
                                {nombreDoctor(d.id_doctor)} — {d.especialidad.nombre}
                              </option>
                            ))}
                        </select>
                      </label>

                      <label>
                        Día de la semana
                        <select
                          value={horario.diaSemana}
                          onChange={e => setHorario(h => ({
                            ...h, diaSemana: Number(e.target.value),
                          }))}
                        >
                          {Object.entries(DIAS_SEMANA).map(([dia, nombre]) => (
                            <option key={dia} value={dia}>{nombre}</option>
                          ))}
                        </select>
                      </label>

                      {([
                        ['horaInicio', 'Hora de inicio', 'time'],
                        ['horaFin', 'Hora de fin', 'time'],
                        ['vigenciaDesde', 'Vigencia desde', 'date'],
                        ['vigenciaHasta', 'Vigencia hasta', 'date'],
                      ] as const).map(([campo, etiqueta, tipo]) => (
                        <label key={campo}>
                          {etiqueta}
                          <input
                            required
                            type={tipo}
                            value={horario[campo]}
                            onChange={e => setHorario(h => ({
                              ...h, [campo]: e.target.value,
                            }))}
                          />
                        </label>
                      ))}

                      <label>
                        Estado del horario
                        <select
                          value={String(horario.activo)}
                          onChange={e => setHorario(h => ({
                            ...h, activo: e.target.value === 'true',
                          }))}
                        >
                          <option value="true">Activo</option>
                          <option value="false">Inactivo</option>
                        </select>
                      </label>

                    </div>
                  </fieldset>

                  <div className="admin-warning-box">
                    <CalendarDays size={20} />
                    <div>
                      <strong>Disponibilidad médica</strong>
                      <span>
                        Los cambios de horario no cancelan automáticamente
                        las citas existentes.
                      </span>
                    </div>
                  </div>

                  <div className="admin-modal-actions">
                    <button type="button" className="admin-secondary-button" onClick={cerrarModal} disabled={procesando}>
                      Cancelar
                    </button>
                    <button type="submit" className="admin-primary-button" disabled={procesando}>
                      {procesando ? 'Guardando...' : 'Guardar horario'}
                    </button>
                  </div>
                </form>
              )}

              {errorModal && (
                <p id="error-modal-administrador" role="alert" className="aviso-error" tabIndex={-1}>
                  {errorModal}
                </p>
              )}
          </DialogoModal>
        )}

      </div>
    </AdministradorLayout>
  )
}

export default AdministradorUsuariosPage
