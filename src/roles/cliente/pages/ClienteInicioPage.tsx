import { useHoraActual } from '../../../ui/useHoraActual'
import { useEffect, useState } from 'react'

import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Stethoscope,
} from 'lucide-react'

import { useNavigate } from 'react-router-dom'

import ClienteLayout from '../components/ClienteLayout'

import {
  clienteService,
  fechaActualLima,
  formatearFecha,
  formatearHora,
} from '../../../services/clienteService'

import type {
  PerfilCliente,
  CitaCliente,
} from '../../../services/clienteService'

import type {
  Consulta,
} from '../../../services/promotorService'

import '../styles/ClienteInicioPage.css'

function ClienteInicioPage() {
  const horaActual = useHoraActual()
  const navigate = useNavigate()

  const [perfil, setPerfil] =
    useState<PerfilCliente | null>(null)

  const [consultas, setConsultas] =
    useState<Consulta[]>([])

  const [citas, setCitas] =
    useState<CitaCliente[]>([])

  const [cargando, setCargando] =
    useState(true)

  const [error, setError] =
    useState('')

  useEffect(() => {
    let vigente = true

    Promise.all([
      clienteService.obtenerPerfil(),
      clienteService.listarConsultas(),
      clienteService.listarCitas(),
    ])
      .then(([datosPerfil, datosConsultas, datosCitas]) => {
        if (!vigente) return

        setPerfil(datosPerfil)
        setConsultas(datosConsultas)
        setCitas(datosCitas)
      })
      .catch((e: Error) => {
        if (vigente) {
          setError(e.message)
        }
      })
      .finally(() => {
        if (vigente) {
          setCargando(false)
        }
      })

    return () => {
      vigente = false
    }
  }, [])

  const hoy = fechaActualLima()

  const limiteVencimiento = new Date(
    `${hoy}T00:00:00-05:00`
  )

  limiteVencimiento.setUTCDate(
    limiteVencimiento.getUTCDate() + 7
  )

  const fechaLimite =
    limiteVencimiento.toISOString().slice(0, 10)

  const disponibles = consultas.filter(
    (consulta) =>
      consulta.estado_consulta === 'DISPONIBLE' &&
      consulta.fecha_vencimiento.slice(0, 10) >= hoy
  )

  const porVencer = consultas.filter(
    (consulta) => {
      const vencimiento =
        consulta.fecha_vencimiento.slice(0, 10)

      return (
        (
          consulta.estado_consulta === 'DISPONIBLE' ||
          consulta.estado_consulta === 'AGENDADA'
        ) &&
        vencimiento >= hoy &&
        vencimiento <= fechaLimite
      )
    }
  )

  const pagosPendientes = consultas.filter(
    (consulta) =>
      consulta.estado_pago === 'PENDIENTE' &&
      (
        consulta.estado_consulta === 'DISPONIBLE' ||
        consulta.estado_consulta === 'AGENDADA'
      )
  )

  const proximasCitas = citas
    .filter(
      (cita) =>
        cita.estado === 'AGENDADA' &&
        new Date(cita.fecha_inicio).getTime()
          > horaActual
    )
    .sort(
      (a, b) =>
        new Date(a.fecha_inicio).getTime() -
        new Date(b.fecha_inicio).getTime()
    )

  const proximaCita = proximasCitas[0]

  const consultaAsociada = consultas.find(
    (consulta) =>
      consulta.id_consulta ===
      proximaCita?.id_consulta
  )

  const nombre =
    perfil?.usuario.nombres.split(' ')[0]

  const datosDisponibles =
    !cargando && !error

  return (
    <ClienteLayout>
      <div className="cliente-inicio">

        <section className="cliente-welcome">
          <div>
            <span className="cliente-welcome-label">
              Portal del cliente
            </span>

            <h1>
              {nombre
                ? `¡Hola, ${nombre}!`
                : 'Hola, bienvenido a MiDoc'}
            </h1>

            <p>
              Consulta el estado de tus consultas médicas,
              revisa tus citas y encuentra disponibilidad
              para agendar tu próxima atención.
            </p>
          </div>

          <div className="cliente-welcome-icon">
            <Stethoscope size={32} />
          </div>
        </section>

        {cargando && (
          <section
            className="cliente-information"
            role="status"
          >
            <Clock3 size={20} />

            <div>
              <strong>Cargando información</strong>

              <p>
                Estamos consultando los datos
                de tu cuenta.
              </p>
            </div>
          </section>
        )}

        {error && (
          <section
            className="cliente-information"
            role="alert"
          >
            <div>
              <strong>
                No se pudo cargar tu información
              </strong>

              <p>{error}</p>

              <button
                type="button"
                onClick={() =>
                  window.location.reload()
                }
              >
                Intentar nuevamente
              </button>
            </div>
          </section>
        )}

        <section className="cliente-summary-grid">

          <article className="cliente-summary-card">
            <div className="cliente-summary-icon">
              <Stethoscope size={22} />
            </div>

            <div>
              <span>Consultas disponibles</span>

              <strong>
                {datosDisponibles
                  ? disponibles.length
                  : '—'}
              </strong>

              <small>
                Consultas adquiridas pendientes de agendar
              </small>
            </div>
          </article>

          <article className="cliente-summary-card">
            <div className="cliente-summary-icon">
              <CalendarDays size={22} />
            </div>

            <div>
              <span>Próxima cita</span>

              <strong>
                {!datosDisponibles
                  ? '—'
                  : proximaCita
                    ? formatearFecha(
                        proximaCita.fecha_inicio
                      )
                    : 'Sin citas'}
              </strong>

              <small>
                {proximaCita
                  ? formatearHora(
                      proximaCita.fecha_inicio
                    )
                  : 'Revisa tus próximas atenciones médicas'}
              </small>
            </div>
          </article>

          <article className="cliente-summary-card">
            <div className="cliente-summary-icon">
              <Clock3 size={22} />
            </div>

            <div>
              <span>Por vencer</span>

              <strong>
                {datosDisponibles
                  ? porVencer.length
                  : '—'}
              </strong>

              <small>
                Consultas que vencen en los próximos 7 días
              </small>
            </div>
          </article>
        </section>

        <div className="cliente-dashboard-grid">

          <section className="cliente-dashboard-card cliente-next-card">

            <div className="cliente-card-heading">
              <div>
                <span>Atención médica</span>
                <h2>Tu próxima cita</h2>
              </div>

              <CalendarDays size={21} />
            </div>

            {!datosDisponibles ? (
              <div className="cliente-empty-state">
                <div className="cliente-empty-icon">
                  <Clock3 size={27} />
                </div>

                <h3>
                  {cargando
                    ? 'Consultando tus citas...'
                    : 'Información no disponible'}
                </h3>
              </div>
            ) : proximaCita ? (
              <div className="cliente-empty-state">

                <div className="cliente-empty-icon">
                  <CalendarDays size={27} />
                </div>

                <h3>
                  {
                    proximaCita.doctor
                      ?.especialidad?.nombre
                    ?? 'Consulta médica'
                  }
                </h3>

                <p>
                  {
                    proximaCita.doctor
                      ?.usuario?.nombres
                    ?? ''
                  }{' '}
                  {
                    proximaCita.doctor
                      ?.usuario?.apellidos
                    ?? ''
                  }
                </p>

                <p>
                  <strong>Fecha: </strong>

                  {
                    formatearFecha(
                      proximaCita.fecha_inicio
                    )
                  }
                </p>

                <p>
                  <strong>Horario: </strong>

                  {
                    formatearHora(
                      proximaCita.fecha_inicio
                    )
                  }
                  {' - '}
                  {
                    formatearHora(
                      proximaCita.fecha_fin
                    )
                  }
                </p>

                <p>
                  <strong>Sede: </strong>

                  {
                    proximaCita.sede?.nombre
                    ?? 'No registrada'
                  }
                </p>

                <p>
                  <strong>Estado de pago: </strong>

                  {
                    consultaAsociada?.estado_pago
                    ?? proximaCita.consulta?.estado_pago
                    ?? 'No disponible'
                  }
                </p>

                <p>
                  Recuerda llegar 20 minutos antes
                  de tu atención.
                </p>

                <button
                  type="button"
                  onClick={() =>
                    navigate('/cliente/citas')
                  }
                >
                  Gestionar mi cita
                  <ArrowRight size={16} />
                </button>
              </div>
            ) : (
              <div className="cliente-empty-state">

                <div className="cliente-empty-icon">
                  <CalendarDays size={27} />
                </div>

                <h3>
                  Aún no tienes una cita próxima
                </h3>

                <p>
                  Cuando agendes una consulta,
                  podrás revisar aquí la fecha
                  y los datos de tu atención.
                </p>

                <button
                  type="button"
                  onClick={() =>
                    navigate('/cliente/consultas')
                  }
                >
                  Revisar mis consultas
                  <ArrowRight size={16} />
                </button>
              </div>
            )}
          </section>

          <section className="cliente-dashboard-card">

            <div className="cliente-card-heading">
              <div>
                <span>Accesos rápidos</span>
                <h2>¿Qué deseas hacer?</h2>
              </div>
            </div>

            <div className="cliente-quick-actions">

              <button
                type="button"
                onClick={() =>
                  navigate('/cliente/consultas')
                }
              >
                <div className="cliente-action-icon">
                  <Stethoscope size={20} />
                </div>

                <div>
                  <strong>Mis consultas</strong>

                  <span>
                    Revisa tus consultas adquiridas
                  </span>
                </div>

                <ArrowRight size={17} />
              </button>

              <button
                type="button"
                onClick={() =>
                  navigate('/cliente/disponibilidad')
                }
              >
                <div className="cliente-action-icon">
                  <Clock3 size={20} />
                </div>

                <div>
                  <strong>
                    Disponibilidad médica
                  </strong>

                  <span>
                    Consulta los horarios disponibles
                  </span>
                </div>

                <ArrowRight size={17} />
              </button>

              <button
                type="button"
                onClick={() =>
                  navigate('/cliente/citas')
                }
              >
                <div className="cliente-action-icon">
                  <CalendarDays size={20} />
                </div>

                <div>
                  <strong>Mis citas</strong>

                  <span>
                    Gestiona tus citas médicas
                  </span>
                </div>

                <ArrowRight size={17} />
              </button>

            </div>
          </section>
        </div>

        {datosDisponibles &&
          pagosPendientes.length > 0 && (
            <section className="cliente-information">

              <Clock3 size={21} />

              <div>
                <strong>Pagos pendientes</strong>

                <p>
                  Tienes {pagosPendientes.length}{' '}
                  {
                    pagosPendientes.length === 1
                      ? 'consulta pendiente de pago.'
                      : 'consultas pendientes de pago.'
                  }{' '}

                  Puedes reservar un horario,
                  pero debes completar el pago
                  antes de recibir atención.
                </p>
              </div>
            </section>
          )}

        {datosDisponibles &&
          porVencer.length > 0 && (
            <section className="cliente-information">

              <Clock3 size={21} />

              <div>
                <strong>
                  Consultas próximas a vencer
                </strong>

                <p>
                  Tienes {porVencer.length}{' '}
                  {
                    porVencer.length === 1
                      ? 'consulta que vence'
                      : 'consultas que vencen'
                  }{' '}

                  dentro de los próximos 7 días.
                  Revisa su vigencia y programa
                  tu atención oportunamente.
                </p>
              </div>
            </section>
          )}

        <section className="cliente-information">

          <CheckCircle2 size={21} />

          <div>
            <strong>Recuerda</strong>

            <p>
              Tus consultas tienen una vigencia
              de un mes desde su adquisición.
              Puedes realizar hasta dos reprogramaciones
              por consulta. Los cambios originados
              por la clínica no consumen este límite.
            </p>
          </div>
        </section>

      </div>
    </ClienteLayout>
  )
}

export default ClienteInicioPage