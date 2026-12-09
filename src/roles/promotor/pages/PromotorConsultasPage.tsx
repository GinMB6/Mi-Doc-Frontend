import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  CalendarPlus,
  ClipboardList,
  Search,
  Eye,
  X,
} from 'lucide-react'
import {
  useNavigate,
  useSearchParams,
} from 'react-router-dom'

import PromotorLayout from '../components/PromotorLayout'
import {
  opcionesClientePromotor, promotorService,
} from '../../../services/promotorService'
import type {
  Consulta,
} from '../../../services/promotorService'

import '../styles/PromotorPages.css'

function formatearFecha(fecha: string) {
  if (!fecha) return 'No registrada'

  const valor = new Date(
    fecha.length === 10
      ? `${fecha}T12:00:00-05:00`
      : fecha
  )

  return valor.toLocaleDateString('es-PE', {
    timeZone: 'America/Lima',
  })
}

function PromotorConsultasPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const [dni, setDni] = useState(
    params.get('dni') ?? ''
  )

  const [dniBuscado, setDniBuscado] = useState(/^\d{8}$/.test(dni) ? dni : '')
  const [filtroPago, setFiltroPago] = useState('TODOS')
  const [filtroEstado, setFiltroEstado] = useState('TODOS')
  const [idSeleccionada, setSeleccionada] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [ahora] = useState(Date.now)
  const [procesando, setProcesando] = useState(false)
  const [cancelando, setCancelando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [evidencia, setEvidencia] = useState<{ voucherUrl: string; numero_operacion: string } | null>(null)
  const datosCliente = useQuery({
    ...opcionesClientePromotor(dniBuscado),
    enabled: dniBuscado.length === 8,
  })
  const resultado = datosCliente.data
  const cargando = datosCliente.isPending && datosCliente.isFetching
  const seleccionada = resultado?.consultas.find(c => c.id_consulta === idSeleccionada)
  const cita = resultado?.citas.find(c => c.id_consulta === idSeleccionada &&
    c.estado === 'AGENDADA' && Date.parse(c.fecha_inicio) > ahora)

  function buscar() {
    setError('')
    if (!/^\d{8}$/.test(dni)) {
      setError('Ingresa un DNI válido.')
      return
    }
    if (dni === dniBuscado) void datosCliente.refetch({ cancelRefetch: false })
    else setDniBuscado(dni)
  }

  function seleccionar(id: number | null) {
    setSeleccionada(id)
    setCancelando(false)
    setMotivo('')
    setEvidencia(null)
    setError('')
  }

  async function operar(tarea: () => Promise<void>) {
    if (procesando) return
    setError('')
    setProcesando(true)
    try {
      await tarea()
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : 'No se pudo completar la operación.')
    } finally {
      setProcesando(false)
    }
  }

  const consultas = (
    resultado?.consultas ?? []
  ).filter((c) => {
    return (
      (
        filtroPago === 'TODOS' ||
        c.estado_pago === filtroPago
      ) &&
      (
        filtroEstado === 'TODOS' ||
        c.estado_consulta === filtroEstado
      )
    )
  })

  function agendar(consulta: Consulta) {
    const clienteDni =
      resultado?.cliente.usuario.dni

    if (!clienteDni) return

    navigate(
      `/promotor/agendamiento?dni=${clienteDni}&consulta=${consulta.id_consulta}`
    )
  }

  return (
    <PromotorLayout>
      <div className="promotor-page">
        <section className="promotor-heading">
          <div>
            <span>Consultas adquiridas</span>
            <h1>Consultas</h1>
            <p>
              Revisa las adquisiciones y brinda
              asistencia al cliente.
            </p>
          </div>

          <div className="promotor-heading-icon">
            <ClipboardList size={25} />
          </div>
        </section>

        <section className="promotor-section-card">
          <form
            className="promotor-dni-search compact"
            onSubmit={(e) => {
              e.preventDefault()
              void buscar()
            }}
          >
            <input
              value={dni}
              maxLength={8}
              inputMode="numeric"
              placeholder="DNI del cliente"
              aria-label="DNI del cliente"
              disabled={cargando || procesando}
              onChange={(e) => {
                setDni(
                  e.target.value.replace(/\D/g, '')
                )
                setDniBuscado('')
                seleccionar(null)
                setError('')
              }}
            />

            <button
              type="submit"
              disabled={cargando || procesando}
            >
              <Search size={17} />
              {cargando ? 'Buscando...' : 'Buscar'}
            </button>
          </form>

          {(error || datosCliente.error) && <p role="alert">{error || datosCliente.error?.message}</p>}
        </section>

        {resultado && (
          <section className="promotor-section-card">
            <div className="promotor-section-heading">
              <span>Cliente</span>
              <h2>
                {resultado.cliente.usuario.nombres}{' '}
                {resultado.cliente.usuario.apellidos}
              </h2>
            </div>

            <div className="promotor-form-grid">
              <label>
                Estado de pago

                <select
                  value={filtroPago}
                  onChange={(e) =>
                    setFiltroPago(e.target.value)
                  }
                >
                  <option value="TODOS">Todos</option>
                  <option value="PAGADA">Pagada</option>
                  <option value="PENDIENTE">
                    Pendiente
                  </option>
                </select>
              </label>

              <label>
                Estado de consulta

                <select
                  value={filtroEstado}
                  onChange={(e) =>
                    setFiltroEstado(e.target.value)
                  }
                >
                  <option value="TODOS">Todos</option>
                  <option value="DISPONIBLE">
                    Disponible
                  </option>
                  <option value="AGENDADA">
                    Agendada
                  </option>
                  <option value="UTILIZADA">
                    Utilizada
                  </option>
                  <option value="VENCIDA">
                    Vencida
                  </option>
                </select>
              </label>
            </div>

            {consultas.length === 0 ? (
              <p>No se encontraron consultas.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="promotor-table">
                  <thead>
                    <tr>
                      <th>Consulta</th>
                      <th>Adquisición</th>
                      <th>Vencimiento</th>
                      <th>Precio</th>
                      <th>Pago</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>

                  <tbody>
                    {consultas.map((c) => (
                      <tr key={c.id_consulta}>
                        <td>#{c.id_consulta}</td>
                        <td>
                          {formatearFecha(c.fecha_compra)}
                        </td>
                        <td>
                          {formatearFecha(c.fecha_vencimiento)}
                        </td>
                        <td>
                          S/ {Number(c.precio).toFixed(2)}
                        </td>
                        <td>
                          <span
                            className={
                              `promotor-status ${
                                c.estado_pago === 'PAGADA'
                                  ? 'paid'
                                  : 'pending'
                              }`
                            }
                          >
                            {c.estado_pago}
                          </span>
                        </td>
                        <td>
                          <span
                            className={
                              `promotor-status ${
                                c.estado_consulta.toLowerCase()
                              }`
                            }
                          >
                            {c.estado_consulta}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="promotor-secondary-button"
                            onClick={() =>
                              seleccionar(c.id_consulta)
                            }
                          >
                            <Eye size={16} />
                            Ver
                          </button>

                          {c.estado_consulta ===
                            'DISPONIBLE' && (
                            <button
                              type="button"
                              className="promotor-primary-button"
                              onClick={() => agendar(c)}
                            >
                              <CalendarPlus size={16} />
                              Agendar
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {seleccionada && (
          <section className="promotor-section-card">
            <div className="promotor-section-heading">
              <h2>
                Consulta #{seleccionada.id_consulta}
              </h2>

              <button
                type="button"
                className="promotor-secondary-button"
                aria-label="Cerrar detalle"
                disabled={procesando}
                onClick={() => seleccionar(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="promotor-form-grid">
              <label>
                Canal
                <input
                  value={seleccionada.canal}
                  readOnly
                />
              </label>

              <label>
                Precio
                <input
                  value={
                    `S/ ${Number(
                      seleccionada.precio
                    ).toFixed(2)}`
                  }
                  readOnly
                />
              </label>

              <label>
                Estado de pago
                <input
                  value={seleccionada.estado_pago}
                  readOnly
                />
              </label>

              <label>
                Estado de consulta
                <input
                  value={seleccionada.estado_consulta}
                  readOnly
                />
              </label>

              <label>
                Reprogramaciones restantes
                <input
                  value={
                    seleccionada.reprogramaciones_restantes
                    ?? 0
                  }
                  readOnly
                />
              </label>

              <label>
                Vencimiento
                <input
                  value={
                    formatearFecha(
                      seleccionada.fecha_vencimiento
                    )
                  }
                  readOnly
                />
              </label>
            </div>

            {seleccionada.estado_pago === 'PENDIENTE' && (
              <p className="promotor-purchase-note">
                El cliente puede reservar una cita,
                pero deberá completar el pago antes
                de recibir atención.
              </p>
            )}

            {seleccionada.canal === 'BCP' && seleccionada.estado_pago === 'PENDIENTE' &&
              ['DISPONIBLE', 'AGENDADA'].includes(seleccionada.estado_consulta) && (
                <form className="promotor-form-grid" key={seleccionada.id_consulta}
                  onSubmit={evento => {
                    evento.preventDefault()
                    const datos = new FormData(evento.currentTarget)
                    const voucher = datos.get('voucher')
                    if (!(voucher instanceof File)) return
                    void operar(async () => {
                      const pago = await promotorService.confirmarPago(
                        seleccionada.id_consulta, String(datos.get('operacion')), voucher,
                      )
                      if (!pago.exito) throw new Error(pago.mensaje ?? 'No se confirmó el pago.')
                    })
                  }}>
                  <label>Número de operación POS
                    <input name="operacion" required maxLength={50} pattern={'[A-Za-z0-9\\x2D]+'} disabled={procesando} />
                  </label>
                  <label>Voucher
                    <input name="voucher" type="file" accept="image/jpeg,image/png,image/webp" required disabled={procesando} />
                  </label>
                  <button type="submit" className="promotor-primary-button" disabled={procesando}>
                    Registrar pago POS
                  </button>
                </form>
              )}

            {seleccionada.canal === 'BCP' && seleccionada.estado_pago === 'PAGADA' && (
              evidencia ? (
                <a href={evidencia.voucherUrl} target="_blank" rel="noopener noreferrer"
                  className="promotor-secondary-button">
                  Abrir voucher POS {evidencia.numero_operacion}
                </a>
              ) : (
                <button type="button" className="promotor-secondary-button" disabled={procesando}
                  onClick={() => void operar(async () => {
                    setEvidencia(await promotorService.obtenerVoucher(seleccionada.id_consulta))
                  })}>
                  Verificar voucher POS
                </button>
              )
            )}

            {cita && (
              <div className="promotor-success-actions">
                {seleccionada.reprogramaciones_restantes > 0 && (
                  <button type="button" className="promotor-secondary-button" disabled={procesando}
                    onClick={() => navigate(
                      `/promotor/agendamiento?dni=${dniBuscado}&consulta=${seleccionada.id_consulta}&reprogramar=${cita.id_cita}`,
                    )}>
                    Reprogramar cita
                  </button>
                )}
                {cancelando ? (
                  <form onSubmit={evento => {
                    evento.preventDefault()
                    void operar(async () => {
                      const cancelacion = await promotorService.cancelar(cita.id_cita, motivo.trim())
                      if (!cancelacion.exito) throw new Error(cancelacion.mensaje ?? 'No se canceló la cita.')
                      setCancelando(false)
                    })
                  }}>
                    <label>Motivo de cancelación (opcional)
                      <input value={motivo} maxLength={250} disabled={procesando}
                        onChange={evento => setMotivo(evento.target.value)} />
                    </label>
                    <button type="submit" className="promotor-primary-button" disabled={procesando}>
                      Confirmar cancelación
                    </button>
                    <button type="button" className="promotor-secondary-button" disabled={procesando}
                      onClick={() => setCancelando(false)}>
                      Volver
                    </button>
                  </form>
                ) : (
                  <button type="button" className="promotor-secondary-button" disabled={procesando}
                    onClick={() => setCancelando(true)}>
                    Cancelar cita
                  </button>
                )}
              </div>
            )}

            {seleccionada.estado_consulta ===
              'DISPONIBLE' && (
              <button
                className="promotor-primary-button"
                onClick={() => agendar(seleccionada)}
              >
                <CalendarPlus size={17} />
                Agendar cita
              </button>
            )}
          </section>
        )}
      </div>
    </PromotorLayout>
  )
}

export default PromotorConsultasPage