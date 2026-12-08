import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { obtenerSesion, apiGet } from '../../../services/api'
import {
  History, Search, Eye, X, Wallet,
  CheckCircle2, CreditCard, Receipt,
  ShieldCheck, Download, Image,
} from 'lucide-react'

import AdministradorLayout from '../components/AdministradorLayout'

import {
  historialService,
  nombrePersona,
  importeSoles,
  fechaPagoLima,
  MEDIOS_PAGO,
} from '../../../services/historialService'

import type {
  OperacionPago,
} from '../../../services/historialService'

import {
  formatearFecha,
  formatearHora,
} from '../../../services/clienteService'

import {
  NOMBRES_ROLES,
} from '../../../services/administradorService'

import '../styles/AdministradorPages.css'

function AdministradorHistorialPage() {
  const [busqueda, setBusqueda] = useState('')
  const [canal, setCanal] = useState('TODOS')
  const [medioPago, setMedioPago] = useState('TODOS')
  const [rol, setRol] = useState('TODOS')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')

  const [seleccionada, setSeleccionada] = useState<OperacionPago | null>(null)
  const [voucherUrl, setVoucherUrl] = useState('')
  const [cargandoVoucher, setCargandoVoucher] = useState(false)
  const [errorVoucher, setErrorVoucher] = useState('')

  const usuario = obtenerSesion()?.usuario
  const perfil = sessionStorage.getItem('midoc_perfil_activo')
  const consulta = useQuery({
    queryKey: ['midoc', usuario?.idUsuario, perfil, 'admin', 'historial-pagos'],
    queryFn: () => apiGet<OperacionPago[]>('/api/admin/historial/pagos'),
    enabled: Boolean(usuario),
  })
  const operaciones = consulta.data ?? []
  const cargando = consulta.isPending
  const error = consulta.data === undefined ? (consulta.error?.message ?? '') : ''

  const rangoInvalido = !!desde && !!hasta && desde > hasta

  const filtradas = operaciones.filter(op => {
    const termino = busqueda.trim().toLowerCase()

    const texto = [
      op.id_compra,
      op.id_consulta,
      op.numero_operacion,
      nombrePersona(op.cliente),
      op.cliente?.dni,
      nombrePersona(op.registrado_por),
      op.registrado_por?.dni,
      nombrePersona(op.confirmado_por),
      op.confirmado_por?.dni,
      op.lugar_compra,
    ].join(' ').toLowerCase()

    const fecha = fechaPagoLima(op.fecha_pago)

    return !rangoInvalido &&
      texto.includes(termino) &&
      (canal === 'TODOS' || op.canal === canal) &&
      (
        medioPago === 'TODOS' ||
        (medioPago === 'SIN_REGISTRO' && !op.medio_pago) ||
        op.medio_pago === medioPago
      ) &&
      (
        rol === 'TODOS' ||
        op.registrado_por?.rol.nombre === rol
      ) &&
      (!desde || (!!fecha && fecha >= desde)) &&
      (!hasta || (!!fecha && fecha <= hasta))
  })

  const total = filtradas.reduce(
    (suma, op) => suma + Math.round(Number(op.precio) * 100),
    0
  ) / 100

  const indicadores = [
    {
      titulo: 'Operaciones pagadas',
      valor: filtradas.length,
      icono: CheckCircle2,
    },
    {
      titulo: 'Importe registrado',
      valor: importeSoles(total),
      icono: Wallet,
    },
    {
      titulo: 'Pagos POS BCP',
      valor: filtradas.filter(op => op.medio_pago === 'POS_BCP').length,
      icono: CreditCard,
    },
    {
      titulo: 'Operaciones con voucher',
      valor: filtradas.filter(op => op.tiene_voucher).length,
      icono: Receipt,
    },
  ]

  function abrirDetalle(op: OperacionPago) {
    setSeleccionada(op)
    setVoucherUrl('')
    setErrorVoucher('')
  }

  function cerrarDetalle() {
    if (cargandoVoucher) return

    setSeleccionada(null)
    setVoucherUrl('')
    setErrorVoucher('')
  }

  async function consultarVoucher() {
    if (!seleccionada || cargandoVoucher) return

    setCargandoVoucher(true)
    setErrorVoucher('')
    setVoucherUrl('')

    try {
      const evidencia = await historialService.obtenerVoucher(
        seleccionada.id_consulta
      )

      if (!evidencia.voucherUrl) {
        throw new Error('No se pudo obtener la evidencia.')
      }

      setVoucherUrl(evidencia.voucherUrl)

    } catch (e) {
      setErrorVoucher(e instanceof Error
        ? e.message
        : 'No se pudo consultar el voucher.')
    } finally {
      setCargandoVoucher(false)
    }
  }

  function limpiarFiltros() {
    setBusqueda('')
    setCanal('TODOS')
    setMedioPago('TODOS')
    setRol('TODOS')
    setDesde('')
    setHasta('')
  }

  function exportarCSV() {
    const escapar = (valor: unknown) => {
      let texto = String(valor ?? '')

      // Previene la ejecución de fórmulas en Excel.
      if (/^[\s]*[=+\-@]|^[\t\r\n]/.test(texto)) {
        texto = "'" + texto
      }

      return `"${texto.replace(/"/g, '""')}"`
    }

    const encabezados = [
      'Compra',
      'Consulta',
      'Fecha de compra',
      'Fecha de pago',
      'Cliente',
      'DNI cliente',
      'Registrado por',
      'DNI registrador',
      'Rol registrador',
      'Confirmado por',
      'DNI confirmador',
      'Canal',
      'Medio de pago',
      'Numero de operacion',
      'Importe PEN',
      'Voucher registrado',
    ]

    const filas = filtradas.map(op => [
      op.id_compra,
      op.id_consulta,
      op.fecha_compra,
      op.fecha_pago
        ? `${fechaPagoLima(op.fecha_pago)} ${formatearHora(op.fecha_pago)}`
        : '',
      nombrePersona(op.cliente),
      op.cliente?.dni,
      nombrePersona(op.registrado_por),
      op.registrado_por?.dni,
      op.registrado_por?.rol.nombre,
      nombrePersona(op.confirmado_por),
      op.confirmado_por?.dni,
      op.canal,
      op.medio_pago,
      op.numero_operacion,
      Number(op.precio).toFixed(2),
      op.tiene_voucher ? 'SI' : 'NO',
    ])

    const contenido = [encabezados, ...filas]
      .map(fila => fila.map(escapar).join(';'))
      .join('\r\n')

    const archivo = new Blob(
      ['\uFEFF', contenido],
      { type: 'text/csv;charset=utf-8;' }
    )

    const url = URL.createObjectURL(archivo)
    const enlace = document.createElement('a')

    enlace.href = url
    enlace.download = 'midoc-historial-pagos.csv'

    document.body.appendChild(enlace)
    enlace.click()
    enlace.remove()

    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <AdministradorLayout>
      <div className="admin-page">

        <header className="admin-heading">
          <div>
            <span>Control financiero</span>
            <h1>Historial de operaciones</h1>
            <p>
              Supervisa los pagos registrados, responsables
              y evidencias de las operaciones de MiDoc.
            </p>
          </div>

          <div className="admin-heading-icon">
            <History size={22} />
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
                  <strong>
                    {cargando || error ? '—' : item.valor}
                  </strong>
                  <small>Operaciones filtradas</small>
                </div>
              </article>
            )
          })}
        </section>

        <section className="admin-section-card">

          <div className="admin-section-heading">
            <div>
              <span>Trazabilidad financiera</span>
              <h2>Pagos confirmados</h2>
            </div>

            <button
              className="admin-primary-button"
              disabled={cargando || !!error || !filtradas.length}
              onClick={exportarCSV}
            >
              <Download size={15} />
              Exportar CSV
            </button>
          </div>

          <div className="admin-history-toolbar">
            <div className="admin-search">
              <Search size={15} />
              <input
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                placeholder="Buscar operación, DNI o trabajador..."
                aria-label="Buscar operación"
              />
            </div>
          </div>

          <div className="admin-payment-filters">

            <label>
              Desde
              <input
                type="date"
                value={desde}
                onChange={e => setDesde(e.target.value)}
              />
            </label>

            <label>
              Hasta
              <input
                type="date"
                value={hasta}
                onChange={e => setHasta(e.target.value)}
              />
            </label>

            <label>
              Canal
              <select
                value={canal}
                onChange={e => setCanal(e.target.value)}
              >
                <option value="TODOS">Todos los canales</option>
                <option value="BCP">BCP</option>
                <option value="CLINICA">Clínica</option>
                <option value="WEB">Web</option>
              </select>
            </label>

            <label>
              Medio de pago
              <select
                value={medioPago}
                onChange={e => setMedioPago(e.target.value)}
              >
                <option value="TODOS">Todos los medios</option>
                {Object.entries(MEDIOS_PAGO).map(([id, nombre]) => (
                  <option key={id} value={id}>{nombre}</option>
                ))}
                <option value="SIN_REGISTRO">No registrado</option>
              </select>
            </label>

            <label>
              Rol del registrador
              <select
                value={rol}
                onChange={e => setRol(e.target.value)}
              >
                <option value="TODOS">Todos los roles</option>
                {Object.entries(NOMBRES_ROLES).map(([id, nombre]) => (
                  <option key={id} value={id}>{nombre}</option>
                ))}
              </select>
            </label>

            <button
              className="admin-secondary-button"
              onClick={limpiarFiltros}
            >
              Limpiar filtros
            </button>
          </div>

          {rangoInvalido && (
            <p role="alert">El rango de fechas no es válido.</p>
          )}

          {cargando && <p role="status">Consultando operaciones...</p>}
          {consulta.isFetching && !cargando && <p role="status">Actualizando operaciones...</p>}
          {consulta.isRefetchError && consulta.data !== undefined && (
            <p role="alert">No se pudo actualizar. Se muestran los últimos datos disponibles.</p>
          )}

          {error && (
            <div role="alert">
              <p>{error}</p>
              <button
                className="admin-secondary-button"
                onClick={() => void consulta.refetch()}
              >
                Intentar nuevamente
              </button>
            </div>
          )}

          {!cargando && !error && (
            <>
              <div className="admin-table-wrapper">
                <table className="admin-table admin-history-table">
                  <thead>
                    <tr>
                      <th>Compra</th>
                      <th>Fecha de pago</th>
                      <th>Cliente</th>
                      <th>Registrado por</th>
                      <th>Confirmado por</th>
                      <th>Medio de pago</th>
                      <th>N.º operación</th>
                      <th>Importe</th>
                      <th>Voucher</th>
                      <th>Detalle</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filtradas.map(op => (
                      <tr key={op.id_consulta}>
                        <td>
                          <div className="admin-history-entity">
                            <strong>#{op.id_compra}</strong>
                            <span>Consulta #{op.id_consulta}</span>
                          </div>
                        </td>

                        <td>
                          <div className="admin-history-date">
                            <strong>
                              {op.fecha_pago
                                ? formatearFecha(op.fecha_pago)
                                : 'No registrada'}
                            </strong>
                            <span>
                              {op.fecha_pago
                                ? formatearHora(op.fecha_pago)
                                : '—'}
                            </span>
                          </div>
                        </td>

                        <td>
                          <div className="admin-history-user">
                            <strong>{nombrePersona(op.cliente)}</strong>
                            <span>DNI {op.cliente?.dni || '—'}</span>
                          </div>
                        </td>

                        <td>
                          <div className="admin-history-user">
                            <strong>
                              {nombrePersona(op.registrado_por)}
                            </strong>
                            <span>
                              {op.registrado_por
                                ? NOMBRES_ROLES[op.registrado_por.rol.nombre]
                                : 'Sin responsable registrado'}
                            </span>
                          </div>
                        </td>

                        <td>
                          <div className="admin-history-user">
                            <strong>
                              {nombrePersona(op.confirmado_por)}
                            </strong>
                            <span>
                              {op.confirmado_por
                                ? NOMBRES_ROLES[op.confirmado_por.rol.nombre]
                                : 'Sin responsable registrado'}
                            </span>
                          </div>
                        </td>

                        <td>
                          <div className="admin-history-entity">
                            <strong>
                              {MEDIOS_PAGO[op.medio_pago || ''] || 'No registrado'}
                            </strong>
                            <span>{op.canal || '—'}</span>
                          </div>
                        </td>

                        <td>{op.numero_operacion || '—'}</td>

                        <td>
                          <strong>{importeSoles(op.precio)}</strong>
                        </td>

                        <td>
                          <span className={`admin-operation-result ${
                            op.tiene_voucher ? 'exitoso' : 'sin-evidencia'
                          }`}>
                            {op.tiene_voucher ? 'Registrado' : 'Sin evidencia'}
                          </span>
                        </td>

                        <td>
                          <button
                            className="admin-icon-button"
                            aria-label={`Ver operación ${op.id_consulta}`}
                            onClick={() => abrirDetalle(op)}
                          >
                            <Eye size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {!filtradas.length && (
                <div className="admin-empty">
                  <Receipt size={28} />
                  <strong>No se encontraron operaciones</strong>
                  <span>Modifica los filtros de búsqueda.</span>
                </div>
              )}

              <div className="admin-results-count">
                Mostrando {filtradas.length} de {operaciones.length} operaciones
              </div>
            </>
          )}
        </section>

        <div className="admin-audit-info">
          <ShieldCheck size={18} />
          <div>
            <strong>Control financiero de solo lectura</strong>
            <span>
              Los pagos y sus responsables se consultan desde
              la base de datos. Los vouchers se mantienen
              en almacenamiento privado.
            </span>
          </div>
        </div>

        {seleccionada && (
          <div className="admin-modal-backdrop">
            <section
              className="admin-modal admin-history-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="operacion-titulo"
            >
              <div className="admin-modal-heading">
                <div>
                  <span>Detalle financiero</span>
                  <h2 id="operacion-titulo">
                    Compra #{seleccionada.id_compra}
                  </h2>
                </div>

                <button
                  onClick={cerrarDetalle}
                  disabled={cargandoVoucher}
                  aria-label="Cerrar detalle"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="admin-operation-banner exitoso">
                <CheckCircle2 size={22} />
                <div>
                  <strong>Pago confirmado</strong>
                  <span>{importeSoles(seleccionada.precio)}</span>
                </div>
              </div>

              <div className="admin-history-detail-grid">
                {[
                  ['Compra', `#${seleccionada.id_compra}`],
                  ['Consulta', `#${seleccionada.id_consulta}`],
                  ['Cliente', nombrePersona(seleccionada.cliente)],
                  ['DNI cliente', seleccionada.cliente?.dni || '—'],
                  ['Fecha de compra', seleccionada.fecha_compra || '—'],
                  ['Fecha de pago', seleccionada.fecha_pago
                    ? `${formatearFecha(seleccionada.fecha_pago)} ${formatearHora(seleccionada.fecha_pago)}`
                    : 'No registrada'],
                  ['Canal', seleccionada.canal || '—'],
                  ['Lugar de compra', seleccionada.lugar_compra || 'No registrado'],
                  ['Medio de pago', MEDIOS_PAGO[seleccionada.medio_pago || ''] || 'No registrado'],
                  ['Número de operación', seleccionada.numero_operacion || 'No registrado'],
                  ['Importe', importeSoles(seleccionada.precio)],
                  ['Estado de consulta', seleccionada.estado_consulta],
                ].map(([campo, valor]) => (
                  <article key={campo}>
                    <span>{campo}</span>
                    <strong>{valor}</strong>
                  </article>
                ))}
              </div>

              <div className="admin-payment-responsibles">
                <article>
                  <span>Trabajador que registró la compra</span>
                  <strong>
                    {nombrePersona(seleccionada.registrado_por)}
                  </strong>
                  <small>
                    DNI: {seleccionada.registrado_por?.dni || '—'}
                  </small>
                  <small>
                    {seleccionada.registrado_por
                      ? NOMBRES_ROLES[seleccionada.registrado_por.rol.nombre]
                      : 'No registrado'}
                  </small>
                </article>

                <article>
                  <span>Trabajador que confirmó el pago</span>
                  <strong>
                    {nombrePersona(seleccionada.confirmado_por)}
                  </strong>
                  <small>
                    DNI: {seleccionada.confirmado_por?.dni || '—'}
                  </small>
                  <small>
                    {seleccionada.confirmado_por
                      ? NOMBRES_ROLES[seleccionada.confirmado_por.rol.nombre]
                      : 'No registrado'}
                  </small>
                </article>
              </div>

              <div className="admin-voucher-panel">
                <h3>Evidencia del pago</h3>

                {seleccionada.tiene_voucher ? (
                  <>
                    <button
                      className="admin-secondary-button"
                      disabled={cargandoVoucher}
                      onClick={consultarVoucher}
                    >
                      <Image size={16} />
                      {cargandoVoucher
                        ? 'Obteniendo evidencia...'
                        : voucherUrl ? 'Actualizar acceso' : 'Visualizar voucher'}
                    </button>

                    {errorVoucher && (
                      <p role="alert">{errorVoucher}</p>
                    )}

                    {voucherUrl && (
                      <img
                        className="admin-voucher-image"
                        src={voucherUrl}
                        alt={`Voucher de la consulta ${seleccionada.id_consulta}`}
                        referrerPolicy="no-referrer"
                        onError={() => {
                          setVoucherUrl('')
                          setErrorVoucher(
                            'No se pudo cargar la imagen. Solicita un nuevo acceso.'
                          )
                        }}
                      />
                    )}
                  </>
                ) : (
                  <p>
                    Esta operación no tiene una fotografía
                    de voucher registrada.
                  </p>
                )}
              </div>

              <div className="admin-modal-actions">
                <button
                  className="admin-primary-button"
                  disabled={cargandoVoucher}
                  onClick={cerrarDetalle}
                >
                  Cerrar detalle
                </button>
              </div>
            </section>
          </div>
        )}

      </div>
    </AdministradorLayout>
  )
}

export default AdministradorHistorialPage