import { cerrarSesionMiDoc } from '../../../services/authService'
import type { ReactNode } from 'react'
import { useMenuLateral } from '../../../ui/useMenuLateral'
import {
  CalendarPlus,
  ClipboardList,
  Home,
  LogOut,
  Menu,
  ShoppingBag,
  Stethoscope,
  Users,
  X,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'

import '../styles/PromotorLayout.css'

type PromotorLayoutProps = {
  children: ReactNode
}

function PromotorLayout({ children }: PromotorLayoutProps) {
  const { menuAbierto, botonMenu, cerrarMenu, alternarMenu } = useMenuLateral('promotor-sidebar', 800)

  return (
    <div className="promotor-shell">
      <button
        type="button"
        className="promotor-mobile-menu"
        ref={botonMenu}
        onClick={alternarMenu}
        aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
        aria-expanded={menuAbierto}
        aria-controls="promotor-sidebar"
      >
        {menuAbierto ? <X size={21} /> : <Menu size={21} />}
      </button>

      {menuAbierto && (
        <button
          type="button"
          className="promotor-overlay"
          tabIndex={-1}
          onClick={cerrarMenu}
          aria-label="Cerrar menú"
        />
      )}

      <aside
        id="promotor-sidebar"
        className={`promotor-sidebar ${
          menuAbierto ? 'promotor-sidebar-open' : ''
        }`}
      >
        <div className="promotor-brand">
          <div className="promotor-brand-icon">
            <Stethoscope size={22} />
          </div>

          <div>
            <strong>MiDoc</strong>
            <span>Portal Promotor BCP</span>
          </div>
        </div>

        <nav className="promotor-navigation">
          <NavLink
            to="/promotor/inicio"
            onClick={cerrarMenu}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            <Home size={18} />
            Inicio
          </NavLink>

          <NavLink
            to="/promotor/clientes"
            onClick={cerrarMenu}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            <Users size={18} />
            Clientes
          </NavLink>

          <NavLink
            to="/promotor/compras"
            onClick={cerrarMenu}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            <ShoppingBag size={18} />
            Registrar compra
          </NavLink>

          <NavLink
            to="/promotor/consultas"
            onClick={cerrarMenu}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            <ClipboardList size={18} />
            Consultas
          </NavLink>

          <NavLink
            to="/promotor/agendamiento"
            onClick={cerrarMenu}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            <CalendarPlus size={18} />
            Agendamiento
          </NavLink>
        </nav>

        <div className="promotor-profile">
          <div className="promotor-profile-info">
            <div className="promotor-profile-avatar">P</div>

            <div>
              <strong>Promotor BCP</strong>
              <span>MiDoc</span>
            </div>
          </div>

          <button type="button" onClick={() => { cerrarMenu(); void cerrarSesionMiDoc() }}>
            <LogOut size={17} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="promotor-main" inert={menuAbierto}>{children}</main>
    </div>
  )
}

export default PromotorLayout