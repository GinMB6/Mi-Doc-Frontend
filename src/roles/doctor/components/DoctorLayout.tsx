import type { ReactNode } from 'react'
import { useState } from 'react'
import {
  CalendarDays, ClipboardList, Home,
  LogOut, Menu, Stethoscope, X,
} from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'

import { obtenerSesion, cerrarSesion } from '../../../services/api'

import '../styles/DoctorLayout.css'

type DoctorLayoutProps = {
  children: ReactNode
}

const enlaces = [
  { ruta: '/doctor/inicio', texto: 'Inicio', icono: Home },
  { ruta: '/doctor/agenda', texto: 'Mi agenda', icono: CalendarDays },
  { ruta: '/doctor/citas', texto: 'Mis citas', icono: ClipboardList },
]

function DoctorLayout({ children }: DoctorLayoutProps) {
  const navigate = useNavigate()
  const [menuAbierto, setMenuAbierto] = useState(false)

  const usuario = obtenerSesion()?.usuario

  const nombreCompleto = usuario
    ? `${usuario.nombres} ${usuario.apellidos}`
    : 'Profesional médico'

  const iniciales = usuario
    ? `${usuario.nombres.charAt(0)}${usuario.apellidos.charAt(0)}`.toUpperCase()
    : 'MD'

  const cerrarMenu = () => setMenuAbierto(false)

  function salir() {
    cerrarSesion()
    cerrarMenu()
    navigate('/login', { replace: true })
  }

  return (
    <div className="doctor-shell">

      <button
        type="button"
        className="doctor-mobile-menu"
        onClick={() => setMenuAbierto(actual => !actual)}
        aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
        aria-expanded={menuAbierto}
        aria-controls="doctor-sidebar"
      >
        {menuAbierto ? <X size={21} /> : <Menu size={21} />}
      </button>

      {menuAbierto && (
        <button
          type="button"
          className="doctor-overlay"
          onClick={cerrarMenu}
          aria-label="Cerrar menú"
        />
      )}

      <aside
        id="doctor-sidebar"
        className={`doctor-sidebar ${
          menuAbierto ? 'doctor-sidebar-open' : ''
        }`}
      >
        <div className="doctor-brand">
          <div className="doctor-brand-icon">
            <Stethoscope size={22} />
          </div>

          <div>
            <strong>MiDoc</strong>
            <span>Portal médico</span>
          </div>
        </div>

        <nav className="doctor-navigation" aria-label="Navegación médica">
          {enlaces.map(enlace => {
            const Icono = enlace.icono

            return (
              <NavLink
                key={enlace.ruta}
                to={enlace.ruta}
                onClick={cerrarMenu}
                className={({ isActive }) => isActive ? 'active' : ''}
              >
                <Icono size={18} />
                {enlace.texto}
              </NavLink>
            )
          })}
        </nav>

        <div className="doctor-profile">
          <div className="doctor-profile-info">
            <div className="doctor-profile-avatar">
              {iniciales}
            </div>

            <div>
              <strong>{nombreCompleto}</strong>
              <span>Profesional médico</span>
            </div>
          </div>

          <button type="button" onClick={salir}>
            <LogOut size={17} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="doctor-main">
        {children}
      </main>

    </div>
  )
}

export default DoctorLayout