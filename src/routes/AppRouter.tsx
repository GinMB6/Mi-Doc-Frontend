import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom'

import { lazy, Suspense } from 'react'
import type { ReactNode } from 'react'

import { contextoSesion, obtenerSesion } from '../services/api'
import type { Rol } from '../services/api'

import { obtenerPerfilActivo } from '../services/perfilService'

import LoginPage from '../auth/pages/LoginPage'

// AUTENTICACIÓN DIFERIDA
const RegistroPage = lazy(() => import('../auth/pages/RegistroPage'))
const ActivarCuentaPage = lazy(() => import('../auth/pages/ActivarCuentaPage'))
const RecuperarContrasenaPage = lazy(() => import('../auth/pages/RecuperarContrasenaPage'))

// RECEPCIÓN
const RecepcionConsultasPage = lazy(() => import('../roles/recepcion/pages/RecepcionConsultasPage'))
const RecepcionCitasPage = lazy(() => import('../roles/recepcion/pages/RecepcionCitasPage'))
const RecepcionInicioPage = lazy(() => import('../roles/recepcion/pages/RecepcionInicioPage'))
const RecepcionClientesPage = lazy(() => import('../roles/recepcion/pages/RecepcionClientesPage'))

// CLIENTE
const ClienteInicioPage = lazy(() => import('../roles/cliente/pages/ClienteInicioPage'))
const ClienteConsultasPage = lazy(() => import('../roles/cliente/pages/ClienteConsultasPage'))
const ClienteConsultaDetallePage = lazy(() => import('../roles/cliente/pages/ClienteConsultaDetallePage'))
const ClienteDisponibilidadPage = lazy(() => import('../roles/cliente/pages/ClienteDisponibilidadPage'))
const ClienteCitasPage = lazy(() => import('../roles/cliente/pages/ClienteCitasPage'))

// DOCTOR
const DoctorInicioPage = lazy(() => import('../roles/doctor/pages/DoctorInicioPage'))
const DoctorAgendaPage = lazy(() => import('../roles/doctor/pages/DoctorAgendaPage'))
const DoctorCitasPage = lazy(() => import('../roles/doctor/pages/DoctorCitasPage'))

// PROMOTOR BCP
const PromotorInicioPage = lazy(() => import('../roles/promotor/pages/PromotorInicioPage'))
const PromotorClientesPage = lazy(() => import('../roles/promotor/pages/PromotorClientesPage'))
const PromotorComprasPage = lazy(() => import('../roles/promotor/pages/PromotorComprasPage'))
const PromotorConsultasPage = lazy(() => import('../roles/promotor/pages/PromotorConsultasPage'))
const PromotorAgendamientoPage = lazy(() => import('../roles/promotor/pages/PromotorAgendamientoPage'))

// ADMINISTRADOR
const AdministradorInicioPage = lazy(() => import('../roles/administrador/pages/AdministradorInicioPage'))
const AdministradorUsuariosPage = lazy(() => import('../roles/administrador/pages/AdministradorUsuariosPage'))
const AdministradorHistorialPage = lazy(() => import('../roles/administrador/pages/AdministradorHistorialPage'))

function CargandoRuta() {
  return (
    <div className="estado-ruta" role="status">
      Cargando...
    </div>
  )
}

function RutaProtegida({
  perfil,
  children,
}: {
  perfil: Rol
  children: ReactNode
}) {
  const sesion = obtenerSesion()

  if (!sesion) {
    return <Navigate to="/login" replace />
  }

  if (!sesion.usuario.perfiles.includes(perfil)) {
    return <Navigate to="/login" replace />
  }

  const perfilActivo = obtenerPerfilActivo()

  if (perfilActivo !== perfil) {
    return <Navigate to="/login" replace />
  }

  return (
    <Suspense
      key={contextoSesion()}
      fallback={<CargandoRuta />}
    >
      {children}
    </Suspense>
  )
}

function proteger(
  perfil: Rol,
  componente: ReactNode
) {
  return (
    <RutaProtegida perfil={perfil}>
      {componente}
    </RutaProtegida>
  )
}

function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<CargandoRuta />}>
        <Routes>

          {/* INICIO */}
          <Route
            path="/"
            element={<Navigate to="/login" replace />}
          />

          {/* AUTENTICACIÓN */}
          <Route
            path="/login"
            element={<LoginPage />}
          />

          <Route
            path="/registro"
            element={<RegistroPage />}
          />

          <Route
            path="/activar-cuenta"
            element={<ActivarCuentaPage />}
          />

          <Route
            path="/recuperar-contrasena"
            element={<RecuperarContrasenaPage />}
          />

          {/* CLIENTE */}
          <Route
            path="/cliente/inicio"
            element={proteger(
              'CLIENTE',
              <ClienteInicioPage />
            )}
          />

          <Route
            path="/cliente/consultas"
            element={proteger(
              'CLIENTE',
              <ClienteConsultasPage />
            )}
          />

          <Route
            path="/cliente/consultas/:id"
            element={proteger(
              'CLIENTE',
              <ClienteConsultaDetallePage />
            )}
          />

          <Route
            path="/cliente/disponibilidad"
            element={proteger(
              'CLIENTE',
              <ClienteDisponibilidadPage />
            )}
          />

          <Route
            path="/cliente/citas"
            element={proteger(
              'CLIENTE',
              <ClienteCitasPage />
            )}
          />

          {/* DOCTOR */}
          <Route
            path="/doctor/inicio"
            element={proteger(
              'DOCTOR',
              <DoctorInicioPage />
            )}
          />

          <Route
            path="/doctor/agenda"
            element={proteger(
              'DOCTOR',
              <DoctorAgendaPage />
            )}
          />

          <Route
            path="/doctor/citas"
            element={proteger(
              'DOCTOR',
              <DoctorCitasPage />
            )}
          />

          {/* RECEPCIÓN */}
          <Route
            path="/recepcion/inicio"
            element={proteger(
              'RECEPCION',
              <RecepcionInicioPage />
            )}
          />

          <Route
            path="/recepcion/clientes"
            element={proteger(
              'RECEPCION',
              <RecepcionClientesPage />
            )}
          />

          <Route
            path="/recepcion/consultas"
            element={proteger(
              'RECEPCION',
              <RecepcionConsultasPage />
            )}
          />

          <Route
            path="/recepcion/citas"
            element={proteger(
              'RECEPCION',
              <RecepcionCitasPage />
            )}
          />

          {/* PROMOTOR BCP */}
          <Route
            path="/promotor/inicio"
            element={proteger(
              'PROMOTOR_BCP',
              <PromotorInicioPage />
            )}
          />

          <Route
            path="/promotor/clientes"
            element={proteger(
              'PROMOTOR_BCP',
              <PromotorClientesPage />
            )}
          />

          <Route
            path="/promotor/compras"
            element={proteger(
              'PROMOTOR_BCP',
              <PromotorComprasPage />
            )}
          />

          <Route
            path="/promotor/consultas"
            element={proteger(
              'PROMOTOR_BCP',
              <PromotorConsultasPage />
            )}
          />

          <Route
            path="/promotor/agendamiento"
            element={proteger(
              'PROMOTOR_BCP',
              <PromotorAgendamientoPage />
            )}
          />

          {/* ADMINISTRADOR */}
          <Route
            path="/administrador/inicio"
            element={proteger(
              'ADMINISTRADOR',
              <AdministradorInicioPage />
            )}
          />

          <Route
            path="/administrador/usuarios"
            element={proteger(
              'ADMINISTRADOR',
              <AdministradorUsuariosPage />
            )}
          />

          <Route
            path="/administrador/historial"
            element={proteger(
              'ADMINISTRADOR',
              <AdministradorHistorialPage />
            )}
          />

          {/* RUTA INEXISTENTE */}
          <Route
            path="*"
            element={<Navigate to="/login" replace />}
          />

        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default AppRouter