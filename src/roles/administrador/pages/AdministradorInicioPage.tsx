import { useEffect, useState } from 'react'
import {
  Activity, ArrowRight, CalendarDays, History,
  ShieldCheck, Stethoscope, UserCog, Users,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import AdministradorLayout from '../components/AdministradorLayout'
import { obtenerSesion } from '../../../services/api'
import { administradorService } from '../../../services/administradorService'
import type {
  DashboardAdministrador,
  UsuarioAdministrador,
} from '../../../services/administradorService'

import '../styles/AdministradorPages.css'

function AdministradorInicioPage() {
  const navigate = useNavigate()

  const [dashboard, setDashboard] = useState<DashboardAdministrador | null>(null)
  const [usuarios, setUsuarios] = useState<UsuarioAdministrador[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)

  const usuario = obtenerSesion()?.usuario
  const nombre = usuario?.nombres.split(' ')[0]

  useEffect(() => {
    let vigente = true

    setCargando(true)
    setError('')

    Promise.all([
      administradorService.obtenerDashboard(),
      administradorService.listarUsuarios(),
    ])
      .then(([datos, lista]) => {
        if (vigente) {
          setDashboard(datos)
          setUsuarios(lista)
        }
      })
      .catch(e => {
        if (vigente) {
          setError(e instanceof Error
            ? e.message
            : 'No se pudo cargar el panel administrativo.')
        }
      })
      .finally(() => {
        if (vigente) setCargando(false)
      })

    return () => { vigente = false }
  }, [revision])

  const activos = usuarios.filter(u => u.activo).length

  const doctoresActivos = usuarios.filter(
    u => u.activo && u.rol?.nombre === 'DOCTOR'
  ).length

  const totalCitas = dashboard
    ? dashboard.citasAgendadas +
      dashboard.citasAtendidas +
      dashboard.citasCanceladas +
      dashboard.citasNoAsistidas
    : 0

  const indicadores = [
    {
      titulo: 'Usuarios registrados',
      valor: dashboard?.usuarios,
      detalle: 'Total en el sistema',
      icono: Users,
    },
    {
      titulo: 'Doctores activos',
      valor: doctoresActivos,
      detalle: 'Personal médico habilitado',
      icono: Stethoscope,
    },
    {
      titulo: 'Citas registradas',
      valor: totalCitas,
      detalle: 'Total histórico',
      icono: CalendarDays,
    },
    {
      titulo: 'Usuarios activos',
      valor: activos,
      detalle: `${usuarios.length - activos} usuarios inactivos`,
      icono: Activity,
    },
  ]

  const accesos = [
    {
      titulo: 'Usuarios y roles',
      descripcion: 'Gestiona trabajadores, cuentas y horarios médicos.',
      ruta: '/administrador/usuarios',
      icono: UserCog,
    },
    {
      titulo: 'Historial de citas',
      descripcion: 'Consulta las citas registradas dentro del sistema.',
      ruta: '/administrador/historial',
      icono: History,
    },
  ]

  const resumen = [
    {
      titulo: 'Citas agendadas',
      descripcion: 'Atenciones pendientes',
      valor: dashboard?.citasAgendadas,
    },
    {
      titulo: 'Citas atendidas',
      descripcion: 'Atenciones realizadas',
      valor: dashboard?.citasAtendidas,
    },
    {
      titulo: 'Citas canceladas',
      descripcion: 'Reservas canceladas',
      valor: dashboard?.citasCanceladas,
    },
    {
      titulo: 'Pacientes que no asistieron',
      descripcion: 'Inasistencias registradas',
      valor: dashboard?.citasNoAsistidas,
    },
    {
      titulo: 'Consultas pagadas',
      descripcion: 'Pagos confirmados',
      valor: dashboard?.pagosConfirmados,
    },
    {
      titulo: 'Consultas pendientes de pago',
      descripcion: 'Pagos por confirmar',
      valor: dashboard?.pagosPendientes,
    },
  ]

  const mostrarValor = (valor?: number) =>
    cargando || error ? '—' : valor ?? 0

  return (
    <AdministradorLayout>
      <div className="admin-page">

        <header className="admin-heading">
          <div>
            <span>Panel administrativo</span>
            <h1>Bienvenido, {nombre || 'Administrador'}</h1>
            <p>
              Supervisa los usuarios y consulta la actividad registrada
              dentro del sistema MiDoc.
            </p>
          </div>

          <div className="admin-heading-icon">
            <ShieldCheck size={22} />
          </div>
        </header>

        {error && (
          <section className="admin-section-card" role="alert">
            <p>{error}</p>

            <button
              className="admin-text-button"
              onClick={() => setRevision(actual => actual + 1)}
            >
              Intentar nuevamente
            </button>
          </section>
        )}

        <section className="admin-summary-grid" aria-busy={cargando}>
          {indicadores.map(indicador => {
            const Icono = indicador.icono

            return (
              <article key={indicador.titulo}>
                <div className="admin-summary-icon">
                  <Icono size={20} />
                </div>

                <div>
                  <span>{indicador.titulo}</span>
                  <strong>{mostrarValor(indicador.valor)}</strong>
                  <small>
                    {cargando || error ? '—' : indicador.detalle}
                  </small>
                </div>
              </article>
            )
          })}
        </section>

        <div className="admin-home-grid">

          <section className="admin-section-card">
            <div className="admin-section-heading">
              <div>
                <span>Accesos rápidos</span>
                <h2>Administración del sistema</h2>
              </div>
            </div>

            <div className="admin-quick-actions">
              {accesos.map(acceso => {
                const Icono = acceso.icono

                return (
                  <button
                    key={acceso.ruta}
                    onClick={() => navigate(acceso.ruta)}
                  >
                    <div className="admin-quick-icon">
                      <Icono size={21} />
                    </div>

                    <div>
                      <strong>{acceso.titulo}</strong>
                      <span>{acceso.descripcion}</span>
                    </div>

                    <ArrowRight size={16} />
                  </button>
                )
              })}
            </div>
          </section>

          <section className="admin-section-card">
            <div className="admin-section-heading">
              <div>
                <span>Indicadores del sistema</span>
                <h2>Resumen de operaciones</h2>
              </div>

              <button
                className="admin-text-button"
                onClick={() => navigate('/administrador/historial')}
              >
                Ver historial
                <ArrowRight size={13} />
              </button>
            </div>

            <div className="admin-activity-list">
              {resumen.map(item => (
                <article key={item.titulo}>
                  <div className="admin-activity-marker" />

                  <div>
                    <strong>{item.titulo}</strong>
                    <span>{item.descripcion}</span>
                  </div>

                  <strong>{mostrarValor(item.valor)}</strong>
                </article>
              ))}
            </div>
          </section>

        </div>

        <section className="admin-section-card">
          <div className="admin-section-heading">
            <div>
              <span>Infraestructura médica</span>
              <h2>Recursos disponibles</h2>
            </div>
          </div>

          <div className="admin-activity-list">
            {[
              ['Sedes activas', dashboard?.sedes],
              ['Especialidades activas', dashboard?.especialidades],
              ['Consultas registradas', dashboard?.consultas],
            ].map(([titulo, valor]) => (
              <article key={String(titulo)}>
                <div className="admin-activity-marker" />

                <div>
                  <strong>{titulo}</strong>
                </div>

                <strong>
                  {mostrarValor(typeof valor === 'number' ? valor : undefined)}
                </strong>
              </article>
            ))}
          </div>
        </section>

      </div>
    </AdministradorLayout>
  )
}

export default AdministradorInicioPage