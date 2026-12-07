import { useState } from 'react'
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
  promotorService,
} from '../../../services/promotorService'
import type {
  ResultadoCliente,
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

  const [resultado, setResultado] =
    useState<ResultadoCliente | null>(null)

  const [filtroPago, setFiltroPago] =
    useState('TODOS')

  const [filtroEstado, setFiltroEstado] =
    useState('TODOS')

  const [seleccionada, setSeleccionada] =
    useState<Consulta | null>(null)

  const [cargando, setCargando] =
    useState(false)

  const [error, setError] = useState('')

  async function buscar() {
    setError('')
    setResultado(null)
    setSeleccionada(null)

    if (!/^\d{8}$/.test(dni)) {
      setError('Ingresa un DNI válido.')
      return
    }

    setCargando(true)

    try {
      setResultado(
        await promotorService.buscarCliente(dni)
      )
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'No se pudieron obtener las consultas.'
      )
    } finally {
      setCargando(false)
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
              disabled={cargando}
              onChange={(e) => {
                setDni(
                  e.target.value.replace(/\D/g, '')
                )
                setResultado(null)
                setSeleccionada(null)
                setError('')
              }}
            />

            <button
              type="submit"
              disabled={cargando}
            >
              <Search size={17} />
              {cargando ? 'Buscando...' : 'Buscar'}
            </button>
          </form>

          {error && <p role="alert">{error}</p>}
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
                              setSeleccionada(c)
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
                onClick={() => setSeleccionada(null)}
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