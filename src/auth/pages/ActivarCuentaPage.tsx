import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import { useNavigate } from 'react-router-dom'

import {
  HeartPulse,
  LockKeyhole,
  ShieldCheck,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle,
} from 'lucide-react'

import {
  prepararActivacion,
  activarCuenta,
  validarNuevaContrasena,
} from '../../services/activacionService'

import '../styles/LoginPage.css'

function ActivarCuentaPage() {
  const navigate = useNavigate()

  const [contrasena, setContrasena] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [mostrar, setMostrar] = useState(false)

  const [validando, setValidando] = useState(true)
  const [enlaceValido, setEnlaceValido] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [completado, setCompletado] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let activo = true

    prepararActivacion()
      .then(() => {
        if (activo) {
          setEnlaceValido(true)
        }
      })
      .catch((err: unknown) => {
        if (activo) {
          setError(
            err instanceof Error
              ? err.message
              : 'No se pudo validar la invitación.'
          )
        }
      })
      .finally(() => {
        if (activo) {
          setValidando(false)
        }
      })

    return () => {
      activo = false
    }
  }, [])

  const guardar = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()

    if (!enlaceValido || guardando) return

    setError('')

    const validacion =
      validarNuevaContrasena(contrasena)

    if (validacion) {
      setError(validacion)
      return
    }

    if (contrasena !== confirmacion) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setGuardando(true)

    try {
      await activarCuenta(contrasena)

      setContrasena('')
      setConfirmacion('')
      setCompletado(true)
      setEnlaceValido(false)

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo activar la cuenta.'
      )
    } finally {
      setGuardando(false)
    }
  }

  return (
    <main className="login-page">

      <section className="login-panel">
        <div className="login-container">

          <div className="brand">
            <div className="brand-icon">
              <HeartPulse size={31} strokeWidth={2.2} />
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
              <ShieldCheck size={17} />
              Activación segura
            </span>

            <h1>
              {completado
                ? '¡Cuenta activada!'
                : 'Activa tu cuenta'}
            </h1>

            <p>
              {completado
                ? 'Ya puedes ingresar con tu DNI y contraseña.'
                : 'Establece tu contraseña para acceder a MiDoc.'}
            </p>

          </div>

          {validando && (
            <p role="status">
              Verificando tu invitación...
            </p>
          )}

          {completado && (
            <>
              <div
                style={{
                  textAlign: 'center',
                  color: '#15803d',
                  margin: '24px 0',
                }}
              >
                <CheckCircle size={65} />

                <p>
                  Tu contraseña se guardó correctamente.
                </p>
              </div>

              <button
                className="login-button"
                onClick={() => navigate('/login', {
                  replace: true,
                })}
              >
                Iniciar sesión
                <ArrowRight size={20} />
              </button>
            </>
          )}

          {!validando &&
            enlaceValido &&
            !completado && (

            <form
              className="login-form"
              onSubmit={guardar}
            >

              <div className="form-group">

                <label htmlFor="nueva-contrasena">
                  Nueva contraseña
                </label>

                <div className="input-container">

                  <LockKeyhole size={20} />

                  <input
                    id="nueva-contrasena"
                    type={mostrar ? 'text' : 'password'}
                    value={contrasena}
                    placeholder="Ingresa tu contraseña"
                    autoComplete="new-password"
                    maxLength={72}
                    disabled={guardando}
                    required
                    onChange={event =>
                      setContrasena(event.target.value)
                    }
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    aria-label="Mostrar u ocultar contraseña"
                    onClick={() => setMostrar(!mostrar)}
                  >
                    {mostrar
                      ? <EyeOff size={20} />
                      : <Eye size={20} />}
                  </button>

                </div>
              </div>

              <div className="form-group">

                <label htmlFor="confirmar-contrasena">
                  Confirmar contraseña
                </label>

                <div className="input-container">

                  <LockKeyhole size={20} />

                  <input
                    id="confirmar-contrasena"
                    type={mostrar ? 'text' : 'password'}
                    value={confirmacion}
                    placeholder="Repite tu contraseña"
                    autoComplete="new-password"
                    maxLength={72}
                    disabled={guardando}
                    required
                    onChange={event =>
                      setConfirmacion(event.target.value)
                    }
                  />

                </div>
              </div>

              <p
                style={{
                  fontSize: '12px',
                  color: '#8175a0',
                  lineHeight: 1.6,
                }}
              >
                Utiliza al menos 8 caracteres,
                una mayúscula, una minúscula
                y un número.
              </p>

              <button
                type="submit"
                className="login-button"
                disabled={guardando}
              >
                {guardando
                  ? 'Activando cuenta...'
                  : 'Activar mi cuenta'}

                <ArrowRight size={20} />
              </button>

            </form>
          )}

          {error && (
            <p
              role="alert"
              style={{
                color: '#c62828',
                fontSize: '14px',
                marginTop: '16px',
              }}
            >
              {error}
            </p>
          )}

          {!validando &&
            !enlaceValido &&
            !completado && (

            <div className="register-section">
              <button
                onClick={() => navigate('/login')}
              >
                Volver al inicio de sesión
              </button>
            </div>
          )}

          <div className="security-message">
            <ShieldCheck size={15} />
            Tu información está protegida
          </div>

        </div>
      </section>

      <section className="hero-panel">

        <div className="hero-overlay" />

        <div className="hero-content">

          <div className="hero-logo">
            <HeartPulse size={35} />
            <span>MiDoc</span>
          </div>

          <h2>
            Bienvenido al equipo MiDoc
          </h2>

          <p>
            Conectamos personas, profesionales
            y servicios para brindar una mejor
            experiencia de atención médica.
          </p>

          <div className="hero-features">
            <div>
              <span>
                <ShieldCheck size={22} />
              </span>

              <p>
                <strong>Acceso seguro</strong>
                Una cuenta personal para todos
                tus perfiles autorizados.
              </p>
            </div>
          </div>

        </div>
      </section>

    </main>
  )
}

export default ActivarCuentaPage