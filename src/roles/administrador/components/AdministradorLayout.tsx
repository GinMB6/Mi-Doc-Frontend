import { useState, type ReactNode } from 'react'
import {
  History, LayoutDashboard, LogOut,
  Menu, ShieldCheck, UserCog, X,
} from 'lucide-react'

import { NavLink, useNavigate } from 'react-router-dom'
import { obtenerSesion, cerrarSesion } from '../../../services/api'

import '../styles/AdministradorLayout.css'

interface AdministradorLayoutProps {
  children: ReactNode
}

const enlaces = [
  {
    ruta: '/administrador/inicio',
    texto: 'Inicio',
    icono: LayoutDashboard,
  },
  {
    ruta: '/administrador/usuarios',
    texto: 'Usuarios y roles',
    icono: UserCog,
  },
  {
    ruta: '/administrador/historial',
    texto: 'Historial',
    icono: History,
  },
]

function AdministradorLayout({ children }: AdministradorLayoutProps) {
  const navigate = useNavigate()
  const [menuAbierto, setMenuAbierto] = useState(false)

  const usuario = obtenerSesion()?.usuario

  const nombre = usuario
    ? `${usuario.nombres} ${usuario.apellidos}`
    : 'Administrador'

  const cerrarMenu = () => setMenuAbierto(false)

  function salir() {
    cerrarSesion()
    cerrarMenu()
    navigate('/login', { replace: true })
  }

  return (
    <div className="admin-shell">

      <button
        type="button"
        className="admin-mobile-menu"
        onClick={() => setMenuAbierto(actual => !actual)}
        aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
        aria-expanded={menuAbierto}
        aria-controls="admin-sidebar"
      >
        {menuAbierto ? <X size={20} /> : <Menu size={20} />}
      </button>

      {menuAbierto && (
        <button
          type="button"
          className="admin-sidebar-overlay"
          onClick={cerrarMenu}
          aria-label="Cerrar menú"
        />
      )}

      <aside
        id="admin-sidebar"
        className={`admin-sidebar ${menuAbierto ? 'open' : ''}`}
      >
        <div className="admin-brand">
          <div className="admin-brand-icon">
            <ShieldCheck size={22} />
          </div>

          <div>
            <strong>MiDoc</strong>
            <span>Administración</span>
          </div>
        </div>

        <div className="admin-profile">
          <div className="admin-profile-avatar">
            <UserCog size={19} />
          </div>

          <div>
            <span>Administrador</span>
            <strong>{nombre}</strong>
          </div>
        </div>

        <nav className="admin-nav" aria-label="Menú administrativo">
          <span className="admin-nav-label">Menú principal</span>

          {enlaces.map(enlace => {
            const Icono = enlace.icono

            return (
              <NavLink
                key={enlace.ruta}
                to={enlace.ruta}
                onClick={cerrarMenu}
                className={({ isActive }) => isActive ? 'active' : ''}
              >
                <Icono size={17} />
                <span>{enlace.texto}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="admin-sidebar-footer">
          <div className="admin-system-status">
            <ShieldCheck size={15} />

            <div>
              <strong>Portal administrativo</strong>
              <span>MiDoc</span>
            </div>
          </div>

          <button
            type="button"
            className="admin-logout"
            onClick={salir}
          >
            <LogOut size={16} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      <main className="admin-main">
        {children}
      </main>

    </div>
  )
}

export default AdministradorLayout