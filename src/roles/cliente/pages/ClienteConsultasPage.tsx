import { useEffect, useState } from 'react'

import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Search,
  Stethoscope,
} from 'lucide-react'

import { useNavigate } from 'react-router-dom'

import ClienteLayout from '../components/ClienteLayout'

import {
  clienteService,
  formatearFecha,
} from '../../../services/clienteService'

import type {
  Consulta,
} from '../../../services/promotorService'

import type {
  CitaCliente,
} from '../../../services/clienteService'

import '../styles/ClienteConsultasPage.css'

const ESTADOS: Record<string, string> = {
  DISPONIBLE: 'Disponible',
  AGENDADA: 'Agendada',
  UTILIZADA: 'Utilizada',
  VENCIDA: 'Vencida',
}

function ClienteConsultasPage() {
  const navigate = useNavigate()

  const [consultas, setConsultas] =
    useState<Consulta[]>([])

  const [citas, setCitas] =
    useState<CitaCliente[]>([])

  const [busqueda, setBusqueda] =
    useState('')

  const [filtro, setFiltro] =
    useState('TODAS')

  const [cargando, setCargando] =
    useState(true)

  const [error, setError] =
    useState('')

  useEffect(() => {
    let vigente = true

    Promise.all([
      clienteService.listarConsultas(),
      clienteService.listarCitas(),
    ])
      .then(([datosConsultas, datosCitas]) => {
        if (!vigente) return

        setConsultas(datosConsultas)
        setCitas(datosCitas)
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
  }, [])

  function obtenerCita(idConsulta: number) {
    return citas
      .filter(
        (c) => c.id_consulta === idConsulta
      )
      .sort((a, b) => {
        const prioridad =
          Number(b.estado === 'AGENDADA') -
          Number(a.estado === 'AGENDADA')

        return prioridad ||
          b.fecha_inicio.localeCompare(a.fecha_inicio)
      })[0]
  }

  function obtenerEspecialidad(
    consulta: Consulta
  ) {
    if (consulta.estado_consulta === 'DISPONIBLE') {
      return 'Especialidad por seleccionar'
    }

    return (
      obtenerCita(consulta.id_consulta)
        ?.doctor?.especialidad?.nombre
      ?? 'Consulta médica'
    )
  }

  const consultasFiltradas = consultas.filter(
    (consulta) => {
      const texto = [
        consulta.id_consulta,
        obtenerEspecialidad(consulta),
        consulta.estado_consulta,
        consulta.estado_pago,
        consulta.canal,
      ].join(' ').toLowerCase()

      return (
        texto.includes(
          busqueda.trim().toLowerCase()
        ) &&
        (
          filtro === 'TODAS' ||
          consulta.estado_consulta === filtro
        )
      )
    }
  )

  return (
    <ClienteLayout>
      <div className="consultas-page">
        <section className="consultas-heading">
          <div>
            <span className="consultas-eyebrow">
              Mis consultas
            </span>

            <h1>Consultas adquiridas</h1>

            <p>
              Revisa tus consultas, su vigencia
              y el estado de tus citas médicas.
            </p>
          </div>

          <div className="consultas-heading-icon">
            <Stethoscope size={31} />
          </div>
        </section>

        <section className="consultas-filters">
          <div className="consultas-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Buscar consulta..."
              aria-label="Buscar consulta"
              value={busqueda}
              onChange={(e) =>
                setBusqueda(e.target.value)
              }
            />
          </div>

          <select
            aria-label="Filtrar consultas por estado"
            value={filtro}
            onChange={(e) =>
              setFiltro(e.target.value)
            }
          >
            <option value="TODAS">
              Todas las consultas
            </option>

            <option value="DISPONIBLE">
              Disponibles
            </option>

            <option value="AGENDADA">
              Agendadas
            </option>

            <option value="UTILIZADA">
              Utilizadas
            </option>

            <option value="VENCIDA">
              Vencidas
            </option>
          </select>
        </section>

        {cargando && (
          <p role="status">
            Cargando tus consultas...
          </p>
        )}

        {error && (
          <p role="alert">{error}</p>
        )}

        {!cargando &&
          !error &&
          consultasFiltradas.length === 0 && (
            <article className="consulta-card">
              <h2>No se encontraron consultas</h2>

              <p>
                No tienes consultas que coincidan
                con los filtros seleccionados.
              </p>
            </article>
          )}

        <section className="consultas-list">
          {consultasFiltradas.map((consulta) => {
            const disponible =
              consulta.estado_consulta === 'DISPONIBLE'

            const agendada =
              consulta.estado_consulta === 'AGENDADA'

            const pagada =
              consulta.estado_pago === 'PAGADA'

            const restantes =
              consulta.reprogramaciones_restantes

            return (
              <article
                className="consulta-card"
                key={consulta.id_consulta}
              >
                <div className="consulta-main">
                  <div className="consulta-icon">
                    {agendada
                      ? <CalendarDays size={24} />
                      : <Stethoscope size={24} />}
                  </div>

                  <div className="consulta-title">
                    <div className="consulta-title-row">
                      <div>
                        <span className="consulta-number">
                          Consulta #{
                            String(
                              consulta.id_consulta
                            ).padStart(3, '0')
                          }
                        </span>

                        <h2>
                          {obtenerEspecialidad(consulta)}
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
                        {disponible
                          ? <CheckCircle2 size={15} />
                          : <Clock3 size={15} />}

                        {
                          ESTADOS[consulta.estado_consulta]
                          ?? consulta.estado_consulta
                        }
                      </span>
                    </div>

                    <p>
                      Adquisición por {consulta.canal}
                      {' — '}
                      S/ {Number(consulta.precio).toFixed(2)}
                    </p>
                  </div>
                </div>

                <div className="consulta-information-grid">
                  <div className="consulta-information-item">
                    <CalendarDays size={17} />

                    <div>
                      <span>Adquirida</span>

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
                    <Clock3 size={17} />

                    <div>
                      <span>Vigente hasta</span>

                      <strong>
                        {
                          formatearFecha(
                            consulta.fecha_vencimiento
                          )
                        }
                      </strong>

                      <small>1 mes de vigencia</small>
                    </div>
                  </div>

                  <div className="consulta-information-item">
                    <CircleDollarSign size={17} />

                    <div>
                      <span>Estado de pago</span>

                      <strong>
                        {pagada ? 'Pagada' : 'Pendiente'}
                      </strong>
                    </div>
                  </div>

                  <div className="consulta-information-item">
                    <ArrowRight size={17} />

                    <div>
                      <span>Reprogramaciones restantes</span>

                      <strong>
                        {restantes ?? 'No disponible'}
                        {restantes != null ? ' de 2' : ''}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="consulta-message">
                  <div>
                    <strong>
                      {disponible
                        ? 'Lista para agendar'
                        : agendada
                          ? 'Tienes una cita programada'
                          : ESTADOS[
                              consulta.estado_consulta
                            ]}
                    </strong>

                    <p>
                      {!pagada && (disponible || agendada)
                        ? 'Completa el pago antes de recibir atención.'
                        : disponible
                          ? 'Selecciona una especialidad y un horario disponible.'
                          : agendada
                            ? 'Consulta los detalles de tu próxima cita.'
                            : 'Puedes revisar el historial de esta consulta.'}
                    </p>
                  </div>

                  <div className="consulta-actions">
                    <button
                      type="button"
                      className="consulta-secondary-button"
                      onClick={() =>
                        navigate(
                          `/cliente/consultas/${consulta.id_consulta}`
                        )
                      }
                    >
                      Ver detalle
                    </button>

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
                        <ArrowRight size={15} />
                      </button>
                    )}

                    {agendada && (
                      <button
                        type="button"
                        className="consulta-primary-button"
                        onClick={() =>
                          navigate('/cliente/citas')
                        }
                      >
                        Ver cita
                        <ArrowRight size={15} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </section>
      </div>
    </ClienteLayout>
  )
}

export default ClienteConsultasPage