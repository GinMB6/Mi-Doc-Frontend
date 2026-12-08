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
  ArrowLeft,
  CheckCircle,
  Mail,
  UserRound,
} from 'lucide-react'

import {
  solicitarRecuperacion,
} from '../../services/authService'

import {
  prepararRecuperacion,
  restablecerContrasena,
} from '../../services/recuperacionService'

import {
  validarNuevaContrasena,
} from '../../services/activacionService'

import {
  cerrarSesion,
} from '../../services/api'

import ErrorCampo from '../../ui/ErrorCampo'
import { useErroresCampos } from '../../ui/useErroresCampos'
import '../styles/LoginPage.css'

type Etapa =
  | 'SOLICITUD'
  | 'VALIDANDO'
  | 'NUEVA_CONTRASENA'
  | 'CORREO_ENVIADO'
  | 'COMPLETADO'
  | 'ENLACE_INVALIDO'

function RecuperarContrasenaPage() {
  const navigate = useNavigate()

  const [etapa, setEtapa] = useState<Etapa>(
    () => window.location.hash
      ? 'VALIDANDO'
      : 'SOLICITUD'
  )

  const [dni, setDni] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const { errores, mostrarErrores, limpiarError, describirCampo } =
    useErroresCampos<'dni-recuperacion' | 'nueva-contrasena' | 'confirmar-contrasena'>()

  useEffect(() => {
    if (etapa !== 'VALIDANDO') return

    let activo = true

    prepararRecuperacion()
      .then(() => {
        if (activo) {
          setEtapa('NUEVA_CONTRASENA')
        }
      })
      .catch((err: unknown) => {
        if (activo) {
          setError(
            err instanceof Error
              ? err.message
              : 'El enlace no es válido.'
          )

          setEtapa('ENLACE_INVALIDO')
        }
      })

    return () => {
      activo = false
    }
  }, [etapa])

  const enviarSolicitud = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()

    if (cargando) return

    setError('')

    if (mostrarErrores({
      'dni-recuperacion': /^\d{8}$/.test(dni)
        ? undefined
        : 'Ingresa los 8 dígitos de tu DNI.',
    })) return

    setCargando(true)

    try {
      await solicitarRecuperacion(dni)

      setDni('')
      setEtapa('CORREO_ENVIADO')

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo enviar la solicitud.'
      )
    } finally {
      setCargando(false)
    }
  }

  const guardarContrasena = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()

    if (cargando) return

    setError('')

    const validacion =
      validarNuevaContrasena(contrasena)

    if (mostrarErrores({
      'nueva-contrasena': contrasena ? validacion ?? undefined : 'Ingresa una contraseña.',
      'confirmar-contrasena': !confirmacion
        ? 'Repite tu contraseña.'
        : confirmacion !== contrasena ? 'Las contraseñas no coinciden.' : undefined,
    })) return

    setCargando(true)

    try {
      await restablecerContrasena(contrasena)

      cerrarSesion()

      setContrasena('')
      setConfirmacion('')
      setEtapa('COMPLETADO')

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cambiar la contraseña.'
      )
    } finally {
      setCargando(false)
    }
  }

  const titulos: Record<Etapa, string> = {
    SOLICITUD: 'Recupera tu contraseña',
    VALIDANDO: 'Verificando enlace',
    NUEVA_CONTRASENA: 'Crea una nueva contraseña',
    CORREO_ENVIADO: 'Revisa tu correo',
    COMPLETADO: '¡Contraseña actualizada!',
    ENLACE_INVALIDO: 'Enlace no disponible',
  }

  const descripciones: Record<Etapa, string> = {
    SOLICITUD:
      'Ingresa tu DNI para recuperar el acceso a tu cuenta.',

    VALIDANDO:
      'Estamos verificando tu solicitud de recuperación.',

    NUEVA_CONTRASENA:
      'Establece una nueva contraseña para acceder a MiDoc.',

    CORREO_ENVIADO:
      'Si existe una cuenta activa asociada al DNI, recibirás un enlace en tu correo registrado.',

    COMPLETADO:
      'Ya puedes iniciar sesión con tu nueva contraseña.',

    ENLACE_INVALIDO:
      'Solicita un nuevo enlace para recuperar tu cuenta.',
  }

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
              <ShieldCheck size={17} />
              Recuperación segura
            </span>

            <h1>{titulos[etapa]}</h1>

            <p>{descripciones[etapa]}</p>

          </div>

          {etapa === 'SOLICITUD' && (

            <form
              className="login-form"
              onSubmit={enviarSolicitud}
              noValidate
            >

              <div className="form-group">

                <label htmlFor="dni-recuperacion">
                  DNI
                </label>

                <div className="input-container">

                  <UserRound size={20} />

                  <input
                    id="dni-recuperacion"
                    name="dni"
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    placeholder="Ingresa tu DNI"
                    autoComplete="username"
                    value={dni}
                    disabled={cargando}
                    required
                    {...describirCampo('dni-recuperacion')}
                    onChange={event => {
                      setDni(
                        event.target.value.replace(
                          /\D/g,
                          ''
                        )
                      )

                      limpiarError('dni-recuperacion')
                      setError('')
                    }}
                  />

                </div>

                <ErrorCampo campo="dni-recuperacion" mensaje={errores['dni-recuperacion']} />
              </div>

              <button
                type="submit"
                className="login-button"
                disabled={cargando}
              >
                {cargando
                  ? 'Enviando solicitud...'
                  : 'Enviar enlace de recuperación'}

                <ArrowRight size={20} />
              </button>

            </form>

          )}

          {etapa === 'VALIDANDO' && (
            <p role="status">
              Verificando tu identidad...
            </p>
          )}

          {etapa === 'CORREO_ENVIADO' && (

            <>

              <div
                style={{
                  textAlign: 'center',
                  color: '#793ec1',
                  margin: '24px 0',
                }}
              >
                <Mail size={65} />
              </div>

              <p
                style={{
                  color: '#8175a0',
                  fontSize: '14px',
                  lineHeight: 1.6,
                  marginBottom: '24px',
                }}
              >
                Revisa también tu carpeta de correo
                no deseado. No compartas el enlace
                con otras personas.
              </p>

              <button
                className="login-button"
                onClick={() =>
                  navigate('/login', {
                    replace: true,
                  })
                }
              >
                Volver al inicio de sesión
                <ArrowRight size={20} />
              </button>

            </>

          )}

          {etapa === 'NUEVA_CONTRASENA' && (

            <form
              className="login-form"
              onSubmit={guardarContrasena}
              noValidate
            >

              <div className="form-group">

                <label htmlFor="nueva-contrasena">
                  Nueva contraseña
                </label>

                <div className="input-container">

                  <LockKeyhole size={20} />

                  <input
                    id="nueva-contrasena"
                    name="contrasena"
                    type={mostrar ? 'text' : 'password'}
                    value={contrasena}
                    placeholder="Nueva contraseña"
                    autoComplete="new-password"
                    maxLength={72}
                    required
                    disabled={cargando}
                    {...describirCampo('nueva-contrasena', 'requisitos-nueva-contrasena')}
                    onChange={event => {
                      setContrasena(event.target.value)
                      limpiarError('nueva-contrasena')
                      limpiarError('confirmar-contrasena')
                      setError('')
                    }}
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    aria-label="Mostrar contraseñas"
                    aria-pressed={mostrar}
                    disabled={cargando}
                    onClick={() => setMostrar(!mostrar)}
                  >
                    {mostrar
                      ? <EyeOff size={20} />
                      : <Eye size={20} />}
                  </button>

                </div>

                <ErrorCampo campo="nueva-contrasena" mensaje={errores['nueva-contrasena']} />
              </div>

              <div className="form-group">

                <label htmlFor="confirmar-contrasena">
                  Confirmar contraseña
                </label>

                <div className="input-container">

                  <LockKeyhole size={20} />

                  <input
                    id="confirmar-contrasena"
                    name="confirmacion"
                    type={mostrar ? 'text' : 'password'}
                    value={confirmacion}
                    placeholder="Repite tu contraseña"
                    autoComplete="new-password"
                    maxLength={72}
                    required
                    disabled={cargando}
                    {...describirCampo('confirmar-contrasena')}
                    onChange={event => {
                      setConfirmacion(event.target.value)
                      limpiarError('confirmar-contrasena')
                      setError('')
                    }}
                  />

                </div>

                <ErrorCampo campo="confirmar-contrasena" mensaje={errores['confirmar-contrasena']} />
              </div>

              <p id="requisitos-nueva-contrasena" className="ayuda-campo">
                Utiliza al menos 8 caracteres,
                una mayúscula, una minúscula
                y un número.
              </p>

              <button
                type="submit"
                className="login-button"
                disabled={cargando}
              >
                {cargando
                  ? 'Guardando contraseña...'
                  : 'Actualizar contraseña'}

                <ArrowRight size={20} />
              </button>

            </form>

          )}

          {etapa === 'COMPLETADO' && (

            <>

              <div
                style={{
                  textAlign: 'center',
                  color: '#15803d',
                  margin: '24px 0',
                }}
              >
                <CheckCircle size={65} />
              </div>

              <button
                className="login-button"
                onClick={() =>
                  navigate('/login', {
                    replace: true,
                  })
                }
              >
                Iniciar sesión
                <ArrowRight size={20} />
              </button>

            </>

          )}

          {error && (

            <p role="alert" className="aviso-error">
              {error}
            </p>

          )}

          {etapa === 'ENLACE_INVALIDO' && (

            <button
              className="login-button"
              onClick={() => {
                setError('')
                setEtapa('SOLICITUD')
              }}
            >
              Solicitar nuevo enlace
              <ArrowRight size={20} />
            </button>

          )}

          {(etapa === 'SOLICITUD' ||
            etapa === 'ENLACE_INVALIDO') && (

            <div className="register-section">

              <button
                type="button"
                onClick={() => navigate('/login')}
              >
                <ArrowLeft size={16} />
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
            Siempre cerca de ti,
            <br />
            en cada etapa.
          </h2>

          <p>
            Recupera el acceso a tus servicios
            médicos de forma sencilla y segura.
          </p>

          <div className="hero-features">

            <div>

              <span>
                <ShieldCheck size={22} />
              </span>

              <p>
                <strong>Protección de tu cuenta</strong>
                Verificamos tu identidad antes
                de actualizar tus credenciales.
              </p>

            </div>

            <div>

              <span>
                <Mail size={22} />
              </span>

              <p>
                <strong>Recuperación por correo</strong>
                Recibe un enlace en tu correo
                electrónico registrado.
              </p>

            </div>

          </div>

        </div>

      </section>

    </main>
  )
}

export default RecuperarContrasenaPage
