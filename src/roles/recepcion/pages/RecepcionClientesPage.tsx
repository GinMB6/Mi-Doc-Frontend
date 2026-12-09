import { ApiError } from '../../../services/api'
import CrearClientePersonal from '../../../components/CrearClientePersonal'
import DialogoModal from '../../../ui/DialogoModal'
import { useState } from 'react'

import {
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Mail,
  Phone,
  Search,
  UserRound,
  X,
} from 'lucide-react'

import {
  useNavigate,
  useSearchParams,
} from 'react-router-dom'

import RecepcionLayout from '../components/RecepcionLayout'

import {
  recepcionService,
} from '../../../services/recepcionService'

import type {
  ResultadoClienteRecepcion,
} from '../../../services/recepcionService'

import {
  formatearFecha,
  formatearHora,
  fechaActualLima,
} from '../../../services/clienteService'

import '../styles/RecepcionPages.css'

function RecepcionClientesPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const dniInicial =
    searchParams.get('dni') ?? ''

  const [busqueda, setBusqueda] =
    useState(dniInicial)

  const [resultado, setResultado] =
    useState<ResultadoClienteRecepcion | null>(null)

  const [mostrarDetalle, setMostrarDetalle] =
    useState(false)

  const [cargando, setCargando] =
    useState(false)

  const [busquedaRealizada, setBusquedaRealizada] =
    useState(false)

  const [error, setError] =
    useState('')

  const [dniNoEncontrado, setDniNoEncontrado] = useState('')

  const [mensaje, setMensaje] =
    useState('')

  const [idPago, setIdPago] =
    useState<number | null>(null)

  const [procesandoPago, setProcesandoPago] =
    useState(false)

  function cerrarDetalle() {
    if (procesandoPago) return
    setMostrarDetalle(false)
    setIdPago(null)
    setError('')
    setMensaje('')
  }

  async function buscarCliente() {
    if (cargando || procesandoPago) return

    setError('')
    setMensaje('')
    setResultado(null)
    setMostrarDetalle(false)
    setBusquedaRealizada(false)
    setDniNoEncontrado('')
    setIdPago(null)

    const dni = busqueda.trim()

    if (!/^\d{8}$/.test(dni)) {
      setError(
        'Ingresa un DNI válido de ocho dígitos.'
      )
      return
    }

    setCargando(true)

    try {
      const datos =
        await recepcionService.buscarCliente(dni)

      setResultado(datos)
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) setDniNoEncontrado(dni)
      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo consultar al cliente.'
      )
    } finally {
      setCargando(false)
      setBusquedaRealizada(true)
    }
  }

  async function confirmarPago() {
    if (
      !resultado ||
      idPago === null ||
      procesandoPago
    ) {
      return
    }

    const consulta = resultado.consultas.find(
      (c) => c.id_consulta === idPago
    )

    if (
      !consulta ||
      consulta.estado_pago !== 'PENDIENTE' ||
      !['CLINICA', 'WEB'].includes(consulta.canal) ||
      consulta.fecha_vencimiento.slice(0, 10) < fechaActualLima() ||
      !['DISPONIBLE', 'AGENDADA'].includes(
        consulta.estado_consulta
      )
    ) {
      setError(
        'Esta consulta no permite confirmar el pago desde recepción.'
      )
      return
    }

    setProcesandoPago(true)
    setError('')
    setMensaje('')

    try {
      const respuesta =
        await recepcionService.confirmarPago(idPago)

      if (!respuesta.exito) {
        throw new Error(
          respuesta.mensaje ??
          'No se pudo confirmar el pago.'
        )
      }

      const consultaPagada = idPago
      const dni = resultado.cliente.usuario.dni

      setResultado((actual) =>
        actual
          ? {
              ...actual,
              consultas: actual.consultas.map(
                (c) =>
                  c.id_consulta === consultaPagada
                    ? {
                        ...c,
                        estado_pago: 'PAGADA',
                      }
                    : c
              ),
            }
          : actual
      )

      setIdPago(null)

      setMensaje(
        'El pago fue confirmado correctamente.'
      )

      try {
        const actualizado =
          await recepcionService.buscarCliente(dni)

        setResultado(actualizado)
      } catch {
        setError(
          'El pago fue registrado, pero no se pudo actualizar toda la información.'
        )
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo confirmar el pago.'
      )
    } finally {
      setProcesandoPago(false)
    }
  }

  function obtenerEspecialidad(
    idConsulta: number
  ) {
    const cita = resultado?.citas
      .filter(
        (c) => c.id_consulta === idConsulta
      )
      .sort((a, b) => {
        const prioridad =
          Number(b.estado === 'AGENDADA') -
          Number(a.estado === 'AGENDADA')

        return prioridad ||
          b.fecha_inicio.localeCompare(
            a.fecha_inicio
          )
      })[0]

    return (
      cita?.doctor?.especialidad?.nombre ??
      'Sin especialidad asignada'
    )
  }

  const usuario = resultado?.cliente.usuario

  const nombreCompleto = usuario
    ? `${usuario.nombres} ${usuario.apellidos}`
    : ''

  const consultasDisponibles =
    resultado?.consultas.filter(
      (c) => c.estado_consulta === 'DISPONIBLE'
    ).length ?? 0

  const pagosPendientes =
    resultado?.consultas.filter(
      (c) => c.estado_pago === 'PENDIENTE'
    ).length ?? 0

  const citasAgendadas =
    resultado?.citas.filter(
      (c) => c.estado === 'AGENDADA'
    ).length ?? 0

  return (
    <RecepcionLayout>
      <div className="recepcion-page">

        <section className="recepcion-heading">
          <div>
            <span>Gestión de clientes</span>

            <h1>Clientes</h1>

            <p>
              Busca a un cliente por DNI y consulta
              su información, consultas adquiridas
              e historial de citas.
            </p>
          </div>

          <div className="recepcion-heading-icon">
            <UserRound size={27} />
          </div>
        </section>

        <section className="recepcion-section-card">

          <form
            className="recepcion-list-toolbar"
            onSubmit={(event) => {
              event.preventDefault()
              void buscarCliente()
            }}
          >
            <div className="recepcion-list-search">
              <Search size={17} />

              <input
                type="text"
                inputMode="numeric"
                maxLength={8}
                placeholder="Ingresa el DNI del cliente..."
                aria-label="DNI del cliente"
                value={busqueda}
                disabled={
                  cargando || procesandoPago
                }
                onChange={(event) => {
                  setBusqueda(
                    event.target.value
                      .replace(/\D/g, '')
                      .slice(0, 8)
                  )

                  setResultado(null)
                  setError('')
                  setMensaje('')
                  setBusquedaRealizada(false)
                  setDniNoEncontrado('')
                }}
              />
            </div>

            <button
              type="submit"
              className="recepcion-primary-small"
              disabled={
                cargando ||
                busqueda.length !== 8
              }
            >
              <Search size={16} />

              {cargando
                ? 'Buscando...'
                : 'Buscar cliente'}
            </button>
          </form>

          {error && !mostrarDetalle && (
            <div
              className="recepcion-empty compact"
              role="alert"
            >
              <strong>{error}</strong>
            </div>
          )}

          {dniNoEncontrado && busqueda === dniNoEncontrado && !resultado && (
            <CrearClientePersonal key={dniNoEncontrado} dni={dniNoEncontrado}
              claseFormulario="recepcion-form-grid" claseBoton="recepcion-secondary-button"
              registrar={recepcionService.crearCliente}
              creado={() => { void buscarCliente() }} />
          )}

          <div className="recepcion-table-wrapper">
            <table className="recepcion-table">
              <thead>
                <tr>
                  <th>DNI</th>
                  <th>Cliente</th>
                  <th>Teléfono</th>
                  <th>Correo</th>
                  <th>Consultas</th>
                  <th>Acción</th>
                </tr>
              </thead>

              <tbody>
                {resultado && usuario ? (
                  <tr>
                    <td>
                      <strong>{usuario.dni}</strong>
                    </td>

                    <td>{nombreCompleto}</td>

                    <td>
                      {
                        usuario.telefono ??
                        'No registrado'
                      }
                    </td>

                    <td>{usuario.correo}</td>

                    <td>
                      <span className="recepcion-count-badge">
                        {resultado.consultas.length}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="recepcion-primary-small"
                        onClick={() =>
                          setMostrarDetalle(true)
                        }
                      >
                        Ver cliente
                      </button>
                    </td>
                  </tr>
                ) : (
                  <tr>
                    <td colSpan={6}>
                      <div className="recepcion-empty">
                        <Search size={25} />

                        <strong>
                          {cargando
                            ? 'Buscando cliente...'
                            : busquedaRealizada
                              ? 'No se obtuvo información del cliente'
                              : 'Busca un cliente'}
                        </strong>

                        <span>
                          {cargando
                            ? 'Consultando la base de datos.'
                            : 'Ingresa un DNI de ocho dígitos para continuar.'}
                        </span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {mostrarDetalle &&
          resultado &&
          usuario && (
            <DialogoModal
              className="recepcion-modal large"
              tituloId="recepcion-cliente-titulo"
              alCerrar={cerrarDetalle}
              ocupado={procesandoPago}
            >

                <div className="recepcion-modal-heading">
                  <div>
                    <span>
                      Información del cliente
                    </span>

                    <h2 id="recepcion-cliente-titulo">
                      {nombreCompleto}
                    </h2>

                    <p>DNI {usuario.dni}</p>
                  </div>

                  <button
                    type="button"
                    disabled={procesandoPago}
                    onClick={cerrarDetalle}
                    aria-label="Cerrar"
                  >
                    <X size={19} />
                  </button>
                </div>

                {error && (
                  <div
                    className="recepcion-empty compact"
                    role="alert"
                  >
                    <strong>{error}</strong>
                  </div>
                )}

                {mensaje && (
                  <div
                    className="recepcion-empty compact"
                    role="status"
                  >
                    <CheckCircle2 size={22} />
                    <strong>{mensaje}</strong>
                  </div>
                )}

                <div className="recepcion-client-info">

                  <div>
                    <Phone size={16} />

                    <span>
                      Teléfono

                      <strong>
                        {
                          usuario.telefono ??
                          'No registrado'
                        }
                      </strong>
                    </span>
                  </div>

                  <div>
                    <Mail size={16} />

                    <span>
                      Correo

                      <strong>
                        {usuario.correo}
                      </strong>
                    </span>
                  </div>

                  <div>
                    <CheckCircle2 size={16} />

                    <span>
                      Consultas disponibles

                      <strong>
                        {consultasDisponibles}
                      </strong>
                    </span>
                  </div>

                  <div>
                    <CreditCard size={16} />

                    <span>
                      Pagos pendientes

                      <strong>
                        {pagosPendientes}
                      </strong>
                    </span>
                  </div>

                  <div>
                    <CalendarDays size={16} />

                    <span>
                      Citas agendadas

                      <strong>
                        {citasAgendadas}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="recepcion-client-consultas">

                  <div className="recepcion-subheading">
                    <div>
                      <span>
                        Consultas adquiridas
                      </span>

                      <h3>
                        Consultas del cliente
                        ({resultado.consultas.length})
                      </h3>
                    </div>

                    <button
                      type="button"
                      className="recepcion-primary-small"
                      disabled={procesandoPago}
                      onClick={() =>
                        navigate(
                          `/recepcion/consultas?dni=${usuario.dni}`
                        )
                      }
                    >
                      Gestionar consultas
                    </button>
                  </div>

                  {resultado.consultas.length > 0 ? (
                    <div className="recepcion-consulta-list">

                      {resultado.consultas.map(
                        (consulta) => {
                          const pagada =
                            consulta.estado_pago ===
                            'PAGADA'

                          const puedeConfirmar =
                            consulta.estado_pago === 'PENDIENTE' &&
                            ['CLINICA', 'WEB'].includes(consulta.canal) &&
                            consulta.fecha_vencimiento.slice(0, 10) >= fechaActualLima() &&
                            [
                              'DISPONIBLE',
                              'AGENDADA',
                            ].includes(
                              consulta.estado_consulta
                            )

                          return (
                            <article
                              key={consulta.id_consulta}
                              className="recepcion-consulta-item"
                            >
                              <div>
                                <span>
                                  Consulta #
                                  {consulta.id_consulta}
                                </span>

                                <strong>
                                  {
                                    obtenerEspecialidad(
                                      consulta.id_consulta
                                    )
                                  }
                                </strong>
                              </div>

                              <div>
                                <span>Estado</span>

                                <strong>
                                  {
                                    consulta.estado_consulta
                                  }
                                </strong>
                              </div>

                              <div>
                                <span>Vigencia</span>

                                <strong>
                                  {
                                    formatearFecha(
                                      consulta.fecha_vencimiento
                                    )
                                  }
                                </strong>
                              </div>

                              <div>
                                <span>Importe</span>

                                <strong>
                                  S/ {
                                    Number(
                                      consulta.precio
                                    ).toFixed(2)
                                  }
                                </strong>
                              </div>

                              <div>
                                <span>Canal</span>

                                <strong>
                                  {consulta.canal}
                                </strong>
                              </div>

                              <div>
                                <span>
                                  Reprogramaciones restantes
                                </span>

                                <strong>
                                  {
                                    consulta.reprogramaciones_restantes
                                    ?? 'No disponible'
                                  }
                                </strong>
                              </div>

                              <div>
                                <span>
                                  Estado de pago
                                </span>

                                <span
                                  className={
                                    `recepcion-payment-badge ${
                                      pagada
                                        ? 'paid'
                                        : 'pending'
                                    }`
                                  }
                                >
                                  {pagada
                                    ? <CheckCircle2 size={13} />
                                    : <CreditCard size={13} />}

                                  {pagada
                                    ? 'Pagada'
                                    : 'Pendiente'}
                                </span>
                              </div>

                              {puedeConfirmar &&
                                idPago !==
                                  consulta.id_consulta && (
                                  <button
                                    type="button"
                                    className="recepcion-confirm-payment"
                                    disabled={
                                      procesandoPago
                                    }
                                    onClick={() => {
                                      setIdPago(
                                        consulta.id_consulta
                                      )

                                      setError('')
                                      setMensaje('')
                                    }}
                                  >
                                    Confirmar pago
                                  </button>
                                )}

                              {!pagada &&
                                consulta.canal ===
                                  'BCP' && (
                                  <div>
                                    <span>
                                      Pago BCP
                                    </span>

                                    <strong>
                                      Requiere evidencia POS
                                    </strong>
                                  </div>
                                )}

                              {idPago ===
                                consulta.id_consulta && (
                                  <div>
                                    <strong>
                                      ¿Confirmas que el pago
                                      fue recibido y verificado?
                                    </strong>

                                    <p>
                                      Esta acción registrará
                                      la confirmación a tu
                                      nombre.
                                      {consulta.canal === 'WEB' && ' Cobra primero con el POS de la clínica.'}
                                    </p>

                                    <button
                                      type="button"
                                      className="recepcion-confirm-payment"
                                      disabled={
                                        procesandoPago
                                      }
                                      onClick={
                                        confirmarPago
                                      }
                                    >
                                      {procesandoPago
                                        ? 'Procesando...'
                                        : 'Sí, confirmar'}
                                    </button>

                                    <button
                                      type="button"
                                      className="recepcion-primary-small"
                                      disabled={
                                        procesandoPago
                                      }
                                      onClick={() =>
                                        setIdPago(null)
                                      }
                                    >
                                      Volver
                                    </button>
                                  </div>
                                )}

                              {consulta.estado_consulta ===
                                'DISPONIBLE' && (
                                  <button
                                    type="button"
                                    className="recepcion-primary-small"
                                    disabled={
                                      procesandoPago
                                    }
                                    onClick={() =>
                                      navigate(
                                        `/recepcion/citas?dni=${usuario.dni}&consulta=${consulta.id_consulta}&modo=agendar`
                                      )
                                    }
                                  >
                                    Agendar cita
                                  </button>
                                )}
                            </article>
                          )
                        }
                      )}
                    </div>
                  ) : (
                    <div className="recepcion-empty compact">
                      <CalendarDays size={24} />

                      <strong>
                        No tiene consultas registradas
                      </strong>
                    </div>
                  )}
                </div>

                <div className="recepcion-client-consultas">

                  <div className="recepcion-subheading">
                    <div>
                      <span>Historial de citas</span>

                      <h3>
                        Citas del cliente
                        ({resultado.citas.length})
                      </h3>
                    </div>
                  </div>

                  {resultado.citas.length === 0 ? (
                    <div className="recepcion-empty compact">
                      <CalendarDays size={24} />

                      <strong>
                        No tiene citas registradas
                      </strong>
                    </div>
                  ) : (
                    <div className="recepcion-table-wrapper">
                      <table className="recepcion-table">
                        <thead>
                          <tr>
                            <th>Cita</th>
                            <th>Especialidad</th>
                            <th>Médico</th>
                            <th>Fecha</th>
                            <th>Hora</th>
                            <th>Sede</th>
                            <th>Estado</th>
                          </tr>
                        </thead>

                        <tbody>
                          {[...resultado.citas]
                            .sort(
                              (a, b) =>
                                b.fecha_inicio.localeCompare(
                                  a.fecha_inicio
                                )
                            )
                            .map((cita) => (
                              <tr key={cita.id_cita}>
                                <td>
                                  #{cita.id_cita}
                                </td>

                                <td>
                                  {
                                    cita.doctor
                                      ?.especialidad
                                      ?.nombre ??
                                    'No registrada'
                                  }
                                </td>

                                <td>
                                  {
                                    cita.doctor
                                      ?.usuario?.nombres
                                    ?? ''
                                  }{' '}
                                  {
                                    cita.doctor
                                      ?.usuario?.apellidos
                                    ?? ''
                                  }
                                </td>

                                <td>
                                  {
                                    formatearFecha(
                                      cita.fecha_inicio
                                    )
                                  }
                                </td>

                                <td>
                                  {
                                    formatearHora(
                                      cita.fecha_inicio
                                    )
                                  }
                                </td>

                                <td>
                                  {
                                    cita.sede?.nombre
                                    ?? 'No registrada'
                                  }
                                </td>

                                <td>
                                  {cita.estado}
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

            </DialogoModal>
          )}

      </div>
    </RecepcionLayout>
  )
}

export default RecepcionClientesPage