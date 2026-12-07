import { useState } from 'react'
import type { FormEvent } from 'react'

import { useNavigate } from 'react-router-dom'

import {
  ArrowRight,
  CalendarDays,
  Eye,
  EyeOff,
  HeartPulse,
  LockKeyhole,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from 'lucide-react'

import {
  iniciarSesion,
  cerrarSesionMiDoc,
} from '../../services/authService'

import {
  obtenerSesion,
  cerrarSesion,
} from '../../services/api'

import type { Rol } from '../../services/api'

import {
  nombresPerfiles,
  obtenerPerfilesDisponibles,
  seleccionarPerfil,
} from '../../services/perfilService'

import ErrorCampo from '../../ui/ErrorCampo'
import { enfocarElemento, useErroresCampos } from '../../ui/useErroresCampos'
import '../styles/LoginPage.css'

function LoginPage() {
  const navigate = useNavigate()

  const [dni, setDni] = useState(
    () => obtenerSesion()?.usuario.dni ?? ''
  )

  const [contrasena, setContrasena] = useState('')

  const [mostrarContrasena, setMostrarContrasena] =
    useState(false)

  const [rolDetectado, setRolDetectado] =
    useState<Rol | null>(
      () => obtenerSesion()?.usuario.rol ?? null
    )

  const [perfilesDisponibles, setPerfilesDisponibles] =
    useState<Rol[]>(
      obtenerPerfilesDisponibles
    )

  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const { errores, mostrarErrores, limpiarError, describirCampo } =
    useErroresCampos<'dni' | 'contrasena'>()

  const ingresar = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()

    if (cargando || rolDetectado) return

    setError('')

    if (mostrarErrores({
      dni: /^\d{8}$/.test(dni) ? undefined : 'Ingresa los 8 dígitos de tu DNI.',
      contrasena: contrasena ? undefined : 'Ingresa tu contraseña.',
    })) return

    setCargando(true)

    try {
      const datos = await iniciarSesion(
        dni,
        contrasena
      )

      const perfiles =
        obtenerPerfilesDisponibles()

      if (perfiles.length === 0) {
        throw new Error(
          'Tu cuenta no tiene perfiles disponibles.'
        )
      }

      setContrasena('')
      setMostrarContrasena(false)

      setRolDetectado(datos.usuario.rol)
      setPerfilesDisponibles(perfiles)
      enfocarElemento('titulo-perfiles')

    } catch (err) {
      cerrarSesion()

      setRolDetectado(null)
      setPerfilesDisponibles([])

      setError(
        err instanceof Error
          ? err.message
          : 'Error al iniciar sesión.'
      )

    } finally {
      setCargando(false)
    }
  }

  const accederPerfil = (perfil: Rol) => {
    if (cargando) return

    setError('')

    try {
      const ruta = seleccionarPerfil(perfil)

      navigate(ruta, {
        replace: true,
      })

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo acceder al perfil.'
      )
    }
  }

  const cambiarCuenta = async () => {
    if (cargando) return

    setCargando(true)

    await cerrarSesionMiDoc()
  }

  const sesion = obtenerSesion()

  return (
    <main className="login-page">

      <section className="login-panel">

        <div className="login-container">

          <div className="brand">

            <div className="brand-icon">
              <HeartPulse
                size={31}
                strokeWidth={2.2}
              />
            </div>

            <div>

              <div className="brand-name">
                Mi<span>Doc</span>
              </div>

              <p>Tu salud, más cerca de ti</p>

            </div>

          </div>

          <div className="login-heading">

            <span className="login-label">
              <Stethoscope size={17} />
              Portal MiDoc
            </span>

            <h1 id="titulo-perfiles" tabIndex={-1}>
              {rolDetectado
                ? `¡Hola, ${sesion?.usuario.nombres ?? 'bienvenido'}!`
                : 'Bienvenido de nuevo'}
            </h1>

            <p>
              {rolDetectado
                ? 'Selecciona el perfil con el que deseas continuar.'
                : 'Ingresa tus credenciales para continuar.'}
            </p>

          </div>

          {!rolDetectado && (

            <form
              onSubmit={ingresar}
              className="login-form"
              noValidate
            >

              <div className="form-group">

                <label htmlFor="dni">
                  DNI
                </label>

                <div className="input-container">

                  <UserRound size={20} />

                  <input
                    id="dni"
                    name="dni"
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    placeholder="Ingresa tu DNI"
                    autoComplete="username"
                    value={dni}
                    disabled={cargando}
                    required
                    {...describirCampo('dni')}
                    onChange={event => {
                      setDni(
                        event.target.value
                          .replace(/\D/g, '')
                          .slice(0, 8)
                      )

                      limpiarError('dni')
                      setError('')
                    }}
                  />

                </div>

                <ErrorCampo campo="dni" mensaje={errores.dni} />

              </div>

              <div className="form-group">

                <div className="password-label">

                  <label htmlFor="contrasena">
                    Contraseña
                  </label>

                  <button
                    type="button"
                    className="forgot-password"
                    disabled={cargando}
                    onClick={() =>
                      navigate(
                        '/recuperar-contrasena'
                      )
                    }
                  >
                    ¿Olvidaste tu contraseña?
                  </button>

                </div>

                <div className="input-container">

                  <LockKeyhole size={20} />

                  <input
                    id="contrasena"
                    name="contrasena"
                    type={
                      mostrarContrasena
                        ? 'text'
                        : 'password'
                    }
                    placeholder="Ingresa tu contraseña"
                    autoComplete="current-password"
                    value={contrasena}
                    disabled={cargando}
                    required
                    {...describirCampo('contrasena')}
                    onChange={event => {
                      setContrasena(
                        event.target.value
                      )

                      limpiarError('contrasena')
                      setError('')
                    }}
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    aria-label="Mostrar contraseña"
                    aria-pressed={mostrarContrasena}
                    onClick={() =>
                      setMostrarContrasena(
                        anterior => !anterior
                      )
                    }
                  >

                    {mostrarContrasena
                      ? <EyeOff size={20} />
                      : <Eye size={20} />}

                  </button>

                </div>

                <ErrorCampo campo="contrasena" mensaje={errores.contrasena} />
              </div>

              <button
                type="submit"
                className="login-button"
                disabled={cargando}
              >

                {cargando
                  ? 'Verificando...'
                  : 'Ingresar'}

                <ArrowRight size={20} />

              </button>

            </form>

          )}

          {rolDetectado &&
            perfilesDisponibles.length > 1 && (

              <div className="profile-selector">

                <div className="profile-divider">

                  <span />

                  <p>
                    ¿Con qué perfil deseas ingresar?
                  </p>

                  <span />

                </div>

                <div className="profile-options">

                  {perfilesDisponibles.map(
                    perfil => (

                      <button
                        key={perfil}
                        type="button"
                        disabled={cargando}
                        onClick={() =>
                          accederPerfil(perfil)
                        }
                      >
                        {nombresPerfiles[perfil]}
                      </button>

                    )
                  )}

                </div>

              </div>

            )}

          {rolDetectado &&
            perfilesDisponibles.length === 1 && (

              <div className="client-access">

                <button
                  type="button"
                  disabled={cargando}
                  onClick={() =>
                    accederPerfil(
                      perfilesDisponibles[0]
                    )
                  }
                >

                  Continuar como{' '}

                  {nombresPerfiles[
                    perfilesDisponibles[0]
                  ].toLowerCase()}

                  <ArrowRight size={18} />

                </button>

              </div>

            )}

          {error && (

            <p role="alert" className="aviso-error">
              {error}
            </p>

          )}

          {rolDetectado ? (

            <div className="register-section">

              <button
                type="button"
                disabled={cargando}
                onClick={cambiarCuenta}
              >

                {cargando
                  ? 'Cerrando sesión...'
                  : 'Ingresar con otra cuenta'}

              </button>

            </div>

          ) : (

            <div className="register-section">

              <span>
                ¿No tienes una cuenta?
              </span>

              <button
                type="button"
                disabled={cargando}
                onClick={() =>
                  navigate('/registro')
                }
              >
                Crear cuenta
              </button>

            </div>

          )}

          <div className="security-message">

            <ShieldCheck size={17} />

            <span>
              Tus datos están protegidos y seguros.
            </span>

          </div>

        </div>

      </section>

      <section className="hero-panel">

        <div className="hero-overlay" />

        <div className="hero-content">

          <div className="hero-logo">

            <HeartPulse size={34} />

            <span>MiDoc</span>

          </div>

          <h2>
            Cuidamos de ti,
            <br />
            en cada etapa.
          </h2>

          <p>
            Gestiona tus consultas y citas médicas
            de forma sencilla, rápida y segura.
          </p>

          <div className="hero-features">

            <div>

              <span>
                <CalendarDays size={21} />
              </span>

              <p>
                <strong>Agenda tus citas</strong>
                Consulta la disponibilidad médica
                fácilmente.
              </p>

            </div>

            <div>

              <span>
                <HeartPulse size={21} />
              </span>

              <p>
                <strong>Gestiona tus consultas</strong>
                Revisa su estado y vigencia cuando
                lo necesites.
              </p>

            </div>

            <div>

              <span>
                <ShieldCheck size={21} />
              </span>

              <p>
                <strong>Atención segura</strong>
                Accede únicamente a las funciones
                de tu perfil.
              </p>

            </div>

          </div>

        </div>

      </section>

    </main>
  )
}

export default LoginPage
