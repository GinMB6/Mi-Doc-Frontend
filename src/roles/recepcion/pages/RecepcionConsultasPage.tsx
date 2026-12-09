import DialogoModal from '../../../ui/DialogoModal'
import { useState } from 'react'
import { CheckCircle2, Clock3, CreditCard, Eye, Search, X, Plus, CalendarDays } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import RecepcionLayout from '../components/RecepcionLayout'
import { recepcionService } from '../../../services/recepcionService'
import type { ResultadoClienteRecepcion } from '../../../services/recepcionService'
import type { Consulta } from '../../../services/promotorService'
import { formatearFecha, fechaActualLima } from '../../../services/clienteService'
import ErrorCampo from '../../../ui/ErrorCampo'
import { useErroresCampos } from '../../../ui/useErroresCampos'

import '../styles/RecepcionPages.css'

const ESTADOS: Record<string, string> = {
  DISPONIBLE: 'Disponible',
  AGENDADA: 'Agendada',
  UTILIZADA: 'Utilizada',
  VENCIDA: 'Vencida',
}

function RecepcionConsultasPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const [busqueda, setBusqueda] = useState(params.get('dni') ?? '')
  const [resultado, setResultado] = useState<ResultadoClienteRecepcion | null>(null)
  const [filtroPago, setFiltroPago] = useState('TODAS')
  const [filtroEstado, setFiltroEstado] = useState('TODOS')

  const [detalle, setDetalle] = useState<Consulta | null>(null)
  const [pago, setPago] = useState<Consulta | null>(null)
  const [mostrarCompra, setMostrarCompra] = useState(false)
  const [precio, setPrecio] = useState(38)

  const [cargando, setCargando] = useState(false)
  const [procesando, setProcesando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const { errores, mostrarErrores, limpiarError, describirCampo } =
    useErroresCampos<'recepcion-consulta-dni'>()

  const usuario = resultado?.cliente.usuario
  const nombre = usuario ? `${usuario.nombres} ${usuario.apellidos}` : ''

  async function buscarCliente() {
    if (cargando || procesando) return

    setError('')
    setMensaje('')
    setResultado(null)

    if (mostrarErrores({
      'recepcion-consulta-dni': /^\d{8}$/.test(busqueda.trim())
        ? undefined
        : 'Ingresa un DNI de 8 dígitos.',
    })) return

    setCargando(true)

    try {
      setResultado(await recepcionService.buscarCliente(busqueda.trim()))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo encontrar al cliente.')
    } finally {
      setCargando(false)
    }
  }

  async function actualizarCliente(dni: string) {
    try {
      setResultado(await recepcionService.buscarCliente(dni))
    } catch {
      setError('La operación fue registrada, pero no se pudo actualizar el listado. Realiza nuevamente la búsqueda.')
    }
  }

  function puedeConfirmar(consulta: Consulta) {
    return (
      consulta.estado_pago === 'PENDIENTE' &&
      ['CLINICA', 'WEB'].includes(consulta.canal) &&
      ['DISPONIBLE', 'AGENDADA'].includes(consulta.estado_consulta) &&
      consulta.fecha_vencimiento.slice(0, 10) >= fechaActualLima()
    )
  }

  async function registrarCompra() {
    if (!resultado || procesando) return

    setProcesando(true)
    setError('')
    setMensaje('')

    try {
      const respuesta = await recepcionService.registrarCompra(
        resultado.cliente.id_cliente,
        precio
      )

      if (!respuesta.exito) {
        throw new Error('No se pudo registrar la compra.')
      }

      setMostrarCompra(false)
      setMensaje(`Consulta #${respuesta.id_consulta} registrada correctamente. Pago pendiente.`)

      await actualizarCliente(resultado.cliente.usuario.dni)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo registrar la compra.')
    } finally {
      setProcesando(false)
    }
  }

  async function confirmarPago() {
    if (!pago || !resultado || procesando || !puedeConfirmar(pago)) return

    setProcesando(true)
    setError('')
    setMensaje('')

    try {
      const respuesta = await recepcionService.confirmarPago(pago.id_consulta)

      if (!respuesta.exito) {
        throw new Error(respuesta.mensaje ?? 'No se pudo confirmar el pago.')
      }

      const idConsulta = pago.id_consulta

      setResultado(actual => actual ? {
        ...actual,
        consultas: actual.consultas.map(c =>
          c.id_consulta === idConsulta
            ? { ...c, estado_pago: 'PAGADA' }
            : c
        ),
      } : actual)

      setPago(null)
      setDetalle(null)
      setMensaje(`Pago de la consulta #${idConsulta} confirmado correctamente.`)

      await actualizarCliente(resultado.cliente.usuario.dni)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo confirmar el pago.')
    } finally {
      setProcesando(false)
    }
  }

  function obtenerEspecialidad(idConsulta: number) {
    const cita = resultado?.citas
      .filter(c => c.id_consulta === idConsulta)
      .sort((a, b) =>
        Number(b.estado === 'AGENDADA') -
        Number(a.estado === 'AGENDADA') ||
        b.fecha_inicio.localeCompare(a.fecha_inicio)
      )[0]

    return cita?.doctor?.especialidad?.nombre ?? 'Sin especialidad asignada'
  }

  function agendar(consulta: Consulta) {
    if (!usuario) return

    navigate(
      `/recepcion/citas?dni=${usuario.dni}&consulta=${consulta.id_consulta}&modo=agendar`
    )
  }

  const consultasFiltradas = (resultado?.consultas ?? []).filter(c =>
    (filtroPago === 'TODAS' || c.estado_pago === filtroPago) &&
    (filtroEstado === 'TODOS' || c.estado_consulta === filtroEstado)
  )

  const errorModal = error && (mostrarCompra || pago !== null)

  return (
    <RecepcionLayout>
      <div className="recepcion-page">

        <section className="recepcion-heading">
          <div>
            <span>Gestión de consultas</span>
            <h1>Consultas adquiridas</h1>
            <p>Registra compras y consulta el estado, vigencia y pago de las consultas de los clientes.</p>
          </div>
          <div className="recepcion-heading-icon">
            <CreditCard size={27} />
          </div>
        </section>

        <section className="recepcion-section-card">

          <form className="recepcion-consultas-toolbar" noValidate onSubmit={e => {
            e.preventDefault()
            void buscarCliente()
          }}>
            <div className="recepcion-busqueda-dni">
              <label htmlFor="recepcion-consulta-dni">DNI del cliente</label>
              <div className="recepcion-list-search">
                <Search size={17} />
                <input
                  id="recepcion-consulta-dni"
                  name="dni"
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  placeholder="Ingresa los 8 dígitos"
                  value={busqueda}
                  disabled={cargando || procesando}
                  required
                  {...describirCampo('recepcion-consulta-dni')}
                  onChange={e => {
                    setBusqueda(e.target.value.replace(/\D/g, '').slice(0, 8))
                    setResultado(null)
                    setError('')
                    setMensaje('')
                    limpiarError('recepcion-consulta-dni')
                  }}
                />
              </div>
              <ErrorCampo campo="recepcion-consulta-dni" mensaje={errores['recepcion-consulta-dni']} />
            </div>

            <button
              type="submit"
              className="recepcion-primary-small"
              disabled={cargando || procesando}
            >
              <Search size={16} />
              {cargando ? 'Buscando...' : 'Buscar'}
            </button>

            <div className="recepcion-filter-group">
              <select aria-label="Estado de pago" value={filtroPago}
                onChange={e => setFiltroPago(e.target.value)}>
                <option value="TODAS">Todos los pagos</option>
                <option value="PAGADA">Pagadas</option>
                <option value="PENDIENTE">Pendientes</option>
              </select>

              <select aria-label="Estado de consulta" value={filtroEstado}
                onChange={e => setFiltroEstado(e.target.value)}>
                <option value="TODOS">Todos los estados</option>
                {Object.entries(ESTADOS).map(([valor, texto]) => (
                  <option key={valor} value={valor}>{texto}</option>
                ))}
              </select>
            </div>
          </form>

          {error && !errorModal && (
            <p role="alert">{error}</p>
          )}

          {mensaje && (
            <p role="status">
              <CheckCircle2 size={17} /> {mensaje}
            </p>
          )}

          {usuario && (
            <div className="recepcion-subheading">
              <div>
                <span>DNI {usuario.dni}</span>
                <h3>{nombre}</h3>
                <p>{resultado?.consultas.length ?? 0} consultas adquiridas</p>
              </div>

              <button
                type="button"
                className="recepcion-primary-small"
                disabled={procesando}
                onClick={() => {
                  setPrecio(38)
                  setError('')
                  setMensaje('')
                  setMostrarCompra(true)
                }}
              >
                <Plus size={17} />
                Registrar compra
              </button>
            </div>
          )}

          <div className="recepcion-table-wrapper">
            <table className="recepcion-table">
              <thead>
                <tr>
                  <th>Consulta</th>
                  <th>DNI</th>
                  <th>Cliente</th>
                  <th>Especialidad</th>
                  <th>Vigencia</th>
                  <th>Pago</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {consultasFiltradas.map(consulta => (
                  <tr key={consulta.id_consulta}>
                    <td><strong>#{consulta.id_consulta}</strong></td>
                    <td>{usuario?.dni}</td>
                    <td>{nombre}</td>
                    <td>{obtenerEspecialidad(consulta.id_consulta)}</td>
                    <td>{formatearFecha(consulta.fecha_vencimiento)}</td>

                    <td>
                      <span className={`recepcion-payment-badge ${
                        consulta.estado_pago === 'PAGADA' ? 'paid' : 'pending'
                      }`}>
                        {consulta.estado_pago === 'PAGADA'
                          ? <CheckCircle2 size={13} />
                          : <Clock3 size={13} />}
                        {consulta.estado_pago === 'PAGADA' ? 'Pagada' : 'Pendiente'}
                      </span>
                    </td>

                    <td>
                      <span className={`recepcion-consulta-status ${consulta.estado_consulta.toLowerCase()}`}>
                        {ESTADOS[consulta.estado_consulta]}
                      </span>
                    </td>

                    <td>
                      <div className="recepcion-actions">
                        <button
                          type="button"
                          className="recepcion-icon-button"
                          aria-label={`Ver consulta ${consulta.id_consulta}`}
                          title="Ver detalle"
                          onClick={() => setDetalle(consulta)}
                        >
                          <Eye size={15} />
                        </button>

                        {puedeConfirmar(consulta) && (
                          <button
                            type="button"
                            className="recepcion-pay-button"
                            disabled={procesando}
                            onClick={() => {
                              setError('')
                              setMensaje('')
                              setPago(consulta)
                            }}
                          >
                            <CreditCard size={14} />
                            Confirmar pago
                          </button>
                        )}

                        {consulta.estado_consulta === 'DISPONIBLE' && (
                          <button
                            type="button"
                            className="recepcion-icon-button"
                            title="Agendar cita"
                            aria-label={`Agendar consulta ${consulta.id_consulta}`}
                            onClick={() => agendar(consulta)}
                          >
                            <CalendarDays size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {consultasFiltradas.length === 0 && (
                  <tr>
                    <td colSpan={8}>
                      <div className="recepcion-empty">
                        <Search size={25} />
                        <strong>
                          {cargando
                            ? 'Consultando información...'
                            : resultado
                              ? 'No encontramos consultas'
                              : 'Busca un cliente por DNI'}
                        </strong>
                        <span>
                          {resultado
                            ? 'Cambia los filtros o registra una compra.'
                            : 'Ingresa el documento del cliente para continuar.'}
                        </span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {detalle && (
          <DialogoModal
            className="recepcion-modal"
            tituloId="titulo-detalle"
            alCerrar={() => setDetalle(null)}
          >

              <div className="recepcion-modal-heading">
                <div>
                  <span>Detalle de consulta</span>
                  <h2 id="titulo-detalle">Consulta #{detalle.id_consulta}</h2>
                  <p>{nombre}</p>
                </div>
                <button type="button" aria-label="Cerrar" onClick={() => setDetalle(null)}>
                  <X size={19} />
                </button>
              </div>

              <div className="recepcion-detail-grid">
                {[
                  ['DNI', usuario?.dni],
                  ['Especialidad', obtenerEspecialidad(detalle.id_consulta)],
                  ['Fecha de adquisición', formatearFecha(detalle.fecha_compra)],
                  ['Vigencia', formatearFecha(detalle.fecha_vencimiento)],
                  ['Importe', `S/ ${Number(detalle.precio).toFixed(2)}`],
                  ['Canal de compra', detalle.canal],
                  ['Estado de consulta', ESTADOS[detalle.estado_consulta]],
                  ['Estado de pago', detalle.estado_pago],
                  ['Reprogramaciones restantes', detalle.reprogramaciones_restantes],
                ].map(([etiqueta, valor]) => (
                  <div key={etiqueta}>
                    <span>{etiqueta}</span>
                    <strong>{valor ?? 'No disponible'}</strong>
                  </div>
                ))}
              </div>

              {detalle.canal === 'BCP' && detalle.estado_pago === 'PENDIENTE' && (
                <div className="recepcion-payment-warning">
                  Esta operación requiere confirmación del pago POS BCP y evidencia del voucher.
                </div>
              )}

              <div className="recepcion-modal-actions">
                {puedeConfirmar(detalle) && (
                  <button
                    type="button"
                    className="recepcion-modal-primary"
                    onClick={() => {
                      setPago(detalle)
                      setDetalle(null)
                      setError('')
                      setMensaje('')
                    }}
                  >
                    <CreditCard size={16} />
                    Confirmar pago
                  </button>
                )}

                {detalle.estado_consulta === 'DISPONIBLE' && (
                  <button type="button" className="recepcion-modal-primary"
                    onClick={() => agendar(detalle)}>
                    <CalendarDays size={16} />
                    Agendar cita
                  </button>
                )}
              </div>
          </DialogoModal>
        )}

        {mostrarCompra && resultado && (
          <DialogoModal
            className="recepcion-modal"
            tituloId="titulo-compra"
            alCerrar={() => setMostrarCompra(false)}
            ocupado={procesando}
          >

              <div className="recepcion-modal-heading">
                <div>
                  <span>Nueva adquisición</span>
                  <h2 id="titulo-compra">Registrar compra</h2>
                  <p>{nombre} — DNI {usuario?.dni}</p>
                </div>
                <button type="button" aria-label="Cerrar" disabled={procesando}
                  onClick={() => setMostrarCompra(false)}>
                  <X size={19} />
                </button>
              </div>

              <div className="recepcion-detail-grid">
                <div>
                  <span>Canal de compra</span>
                  <strong>Clínica</strong>
                </div>

                <div>
                  <span>Fecha de adquisición</span>
                  <strong>{formatearFecha(fechaActualLima())}</strong>
                </div>

                <div>
                  <span>Vigencia</span>
                  <strong>Un mes desde la adquisición</strong>
                </div>

                <div>
                  <span>Estado inicial</span>
                  <strong>Pago pendiente</strong>
                </div>
              </div>

              <form onSubmit={e => {
                e.preventDefault()
                void registrarCompra()
              }}>
                <div className="recepcion-filter-group">
                  <label>
                    Tipo de consulta
                    <select value={precio} disabled={procesando}
                      onChange={e => setPrecio(Number(e.target.value))}>
                      <option value={38}>Consulta general — S/ 38.00</option>
                      <option value={30}>Nutrición — S/ 30.00</option>
                      <option value={65}>Psiquiatría — S/ 65.00</option>
                    </select>
                  </label>
                </div>

                <div className="recepcion-payment-warning">
                  La consulta se registrará como pendiente de pago.
                  Confirma el pago únicamente después de verificar que fue recibido.
                </div>

                {error && <p role="alert">{error}</p>}

                <div className="recepcion-modal-actions">
                  <button type="button" className="recepcion-secondary-button"
                    disabled={procesando} onClick={() => setMostrarCompra(false)}>
                    Cancelar
                  </button>

                  <button type="submit" className="recepcion-modal-primary"
                    disabled={procesando}>
                    <Plus size={16} />
                    {procesando ? 'Registrando...' : 'Registrar compra'}
                  </button>
                </div>
              </form>
          </DialogoModal>
        )}

        {pago && (
          <DialogoModal
            className="recepcion-modal small"
            tituloId="titulo-pago"
            alCerrar={() => setPago(null)}
            ocupado={procesando}
          >

              <div className="recepcion-modal-heading">
                <div>
                  <span>Confirmación</span>
                  <h2 id="titulo-pago">Confirmar pago</h2>
                </div>
                <button type="button" aria-label="Cerrar" disabled={procesando}
                  onClick={() => setPago(null)}>
                  <X size={19} />
                </button>
              </div>

              <div className="recepcion-payment-confirm">
                <div className="recepcion-payment-confirm-icon">
                  <CreditCard size={25} />
                </div>

                <p>
                  Vas a confirmar el pago de la consulta
                  <strong> #{pago.id_consulta}</strong> de <strong>{nombre}</strong>.
                </p>

                <h2>S/ {Number(pago.precio).toFixed(2)}</h2>

                <div className="recepcion-payment-warning">
                  Confirma únicamente si el pago fue recibido y verificado.
                  {pago.canal === 'WEB' && ' Para reservas WEB, cobra primero con el POS de la clínica. '}
                  La operación quedará registrada con tu usuario y fecha.
                </div>
              </div>

              {error && <p role="alert">{error}</p>}

              <div className="recepcion-modal-actions">
                <button type="button" className="recepcion-secondary-button"
                  disabled={procesando} onClick={() => setPago(null)}>
                  Cancelar
                </button>

                <button type="button" className="recepcion-modal-primary"
                  disabled={procesando} onClick={confirmarPago}>
                  <CheckCircle2 size={16} />
                  {procesando ? 'Confirmando...' : 'Sí, confirmar pago'}
                </button>
              </div>
          </DialogoModal>
        )}
      </div>
    </RecepcionLayout>
  )
}

export default RecepcionConsultasPage
