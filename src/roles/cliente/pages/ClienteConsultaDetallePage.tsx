import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Stethoscope,
} from 'lucide-react'

import { useNavigate, useParams } from 'react-router-dom'

import ClienteLayout from '../components/ClienteLayout'

import {
  clienteService,
  formatearFecha,
  formatearHora,
} from '../../../services/clienteService'

import type {
  CitaCliente,
} from '../../../services/clienteService'

import type {
  Consulta,
} from '../../../services/promotorService'

import '../styles/ClienteConsultasPage.css'

function ClienteConsultaDetallePage() {
  const { id } = useParams()
  return <DetalleConsulta key={id} idConsulta={Number(id)} />
}

function DetalleConsulta({ idConsulta }: { idConsulta: number }) {
  const navigate = useNavigate()
  const idValido = Number.isSafeInteger(idConsulta) && idConsulta > 0

  const [consulta, setConsulta] =
    useState<Consulta | null>(null)

  const [citas, setCitas] =
    useState<CitaCliente[]>([])

  const [cargando, setCargando] =
    useState(idValido)

  const [error, setError] =
    useState(idValido ? '' : 'La consulta indicada no es válida.')

  useEffect(() => {
    if (!idValido) return
    let vigente = true

    Promise.all([
      clienteService.listarConsultas(),
      clienteService.listarCitas(),
    ])
      .then(([consultas, historial]) => {
        if (!vigente) return

        const encontrada = consultas.find(
          (c) => c.id_consulta === idConsulta
        )

        if (!encontrada) {
          setError(
            'La consulta no existe o no pertenece a tu cuenta.'
          )
          return
        }

        setConsulta(encontrada)

        setCitas(
          historial
            .filter(
              (c) => c.id_consulta === idConsulta
            )
            .sort(
              (a, b) =>
                b.fecha_inicio.localeCompare(
                  a.fecha_inicio
                )
            )
        )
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
  }, [idConsulta, idValido])

  const citaActiva = citas.find(
    (c) => c.estado === 'AGENDADA'
  )

  const disponible =
    consulta?.estado_consulta === 'DISPONIBLE'

  const pagada =
    consulta?.estado_pago === 'PAGADA'

  return (
    <ClienteLayout>
      <div className="consultas-page">
        <button
          type="button"
          className="consulta-secondary-button"
          onClick={() =>
            navigate('/cliente/consultas')
          }
        >
          <ArrowLeft size={17} />
          Volver a mis consultas
        </button>

        <section className="consultas-heading">
          <div>
            <span className="consultas-eyebrow">
              Información de la consulta
            </span>

            <h1>Detalle de consulta</h1>

            <p>
              Revisa el estado, vigencia e historial
              de tu consulta adquirida.
            </p>
          </div>

          <div className="consultas-heading-icon">
            <Stethoscope size={30} />
          </div>
        </section>

        {cargando && (
          <p role="status">
            Cargando información...
          </p>
        )}

        {error && (
          <p role="alert">{error}</p>
        )}

        {consulta && (
          <>
            <article className="consulta-card">
              <div className="consulta-main">
                <div className="consulta-icon">
                  <Stethoscope size={25} />
                </div>

                <div className="consulta-title">
                  <div className="consulta-title-row">
                    <div>
                      <span className="consulta-number">
                        Consulta #{consulta.id_consulta}
                      </span>

                      <h2>
                        {
                          citaActiva?.doctor
                            ?.especialidad?.nombre
                          ?? 'Consulta médica'
                        }
                      </h2>
                    </div>

                    <span
                      className={
                        `consulta-status ${
                          consulta.estado_consulta
                            .toLowerCase()
                        }`
                      }
                    >
                      {consulta.estado_consulta}
                    </span>
                  </div>

                  <p>
                    Adquirida mediante {consulta.canal}
                  </p>
                </div>
              </div>

              <div className="consulta-information-grid">
                <div className="consulta-information-item">
                  <CalendarDays size={18} />

                  <div>
                    <span>Fecha de adquisición</span>

                    <strong>
                      {
                        formatearFecha(
                          consulta.fecha_compra
                        )
                      }
                    </strong>
                  </div>
                </div>

                <div className="consulta-information-item">
                  <Clock3 size={18} />

                  <div>
                    <span>Fecha de vencimiento</span>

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
                    <span>Importe</span>

                    <strong>
                      S/ {
                        Number(consulta.precio)
                          .toFixed(2)
                      }
                    </strong>
                  </div>
                </div>

                <div className="consulta-information-item">
                  <CheckCircle2 size={18} />

                  <div>
                    <span>Estado de pago</span>

                    <strong>
                      {pagada ? 'Pagada' : 'Pendiente'}
                    </strong>
                  </div>
                </div>

                <div className="consulta-information-item">
                  <div>
                    <span>Reprogramaciones restantes</span>

                    <strong>
                      {
                        consulta.reprogramaciones_restantes
                        ?? 'No disponible'
                      }
                    </strong>
                  </div>
                </div>
              </div>

              {!pagada && (
                <div className="consulta-message">
                  <div>
                    <strong>Pago pendiente</strong>

                    <p>
                      Debes completar el pago antes
                      de recibir atención médica.
                    </p>
                  </div>
                </div>
              )}

              <div className="consulta-actions">
                {disponible && (
                  <button
                    type="button"
                    className="consulta-primary-button"
                    onClick={() =>
                      navigate(
                        `/cliente/disponibilidad?consulta=${consulta.id_consulta}`
                      )
                    }
                  >
                    Agendar cita
                    <ArrowRight size={16} />
                  </button>
                )}

                {citaActiva && (
                  <button
                    type="button"
                    className="consulta-primary-button"
                    onClick={() =>
                      navigate('/cliente/citas')
                    }
                  >
                    Gestionar cita
                    <ArrowRight size={16} />
                  </button>
                )}
              </div>
            </article>

            <section className="consultas-list">
              <h2>Historial de citas</h2>

              {citas.length === 0 && (
                <article className="consulta-card">
                  <p>
                    Todavía no tienes citas asociadas
                    a esta consulta.
                  </p>
                </article>
              )}

              {citas.map((cita) => (
                <article
                  key={cita.id_cita}
                  className="consulta-card"
                >
                  <div className="consulta-main">
                    <div className="consulta-icon">
                      <CalendarDays size={23} />
                    </div>

                    <div className="consulta-title">
                      <div className="consulta-title-row">
                        <div>
                          <span className="consulta-number">
                            Cita #{cita.id_cita}
                          </span>

                          <h2>
                            {
                              cita.doctor?.especialidad
                                ?.nombre
                              ?? 'Consulta médica'
                            }
                          </h2>
                        </div>

                        <span
                          className={
                            `consulta-status ${
                              cita.estado.toLowerCase()
                            }`
                          }
                        >
                          {cita.estado.replaceAll('_', ' ')}
                        </span>
                      </div>

                      <p>
                        {
                          cita.doctor?.usuario?.nombres
                          ?? ''
                        }{' '}
                        {
                          cita.doctor?.usuario?.apellidos
                          ?? ''
                        }
                      </p>
                    </div>
                  </div>

                  <div className="consulta-information-grid">
                    <div className="consulta-information-item">
                      <div>
                        <span>Fecha de atención</span>

                        <strong>
                          {
                            formatearFecha(
                              cita.fecha_inicio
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
                              cita.fecha_inicio
                            )
                          }
                          {' - '}
                          {
                            formatearHora(
                              cita.fecha_fin
                            )
                          }
                        </strong>
                      </div>
                    </div>

                    <div className="consulta-information-item">
                      <div>
                        <span>Sede</span>

                        <strong>
                          {cita.sede?.nombre ?? 'No registrada'}
                        </strong>
                      </div>
                    </div>

                    <div className="consulta-information-item">
                      <div>
                        <span>Duración</span>

                        <strong>
                          {cita.duracion_minutos} minutos
                        </strong>
                      </div>
                    </div>
                  </div>

                  {cita.motivo_cancelacion && (
                    <div className="consulta-message">
                      <div>
                        <strong>Motivo de cancelación</strong>

                        <p>{cita.motivo_cancelacion}</p>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </section>
          </>
        )}
      </div>
    </ClienteLayout>
  )
}

export default ClienteConsultaDetallePage
