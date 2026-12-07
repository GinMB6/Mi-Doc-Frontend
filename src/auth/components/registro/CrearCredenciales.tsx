
import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Circle,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react'
import ErrorCampo from '../../../ui/ErrorCampo'
import { useErroresCampos } from '../../../ui/useErroresCampos'

interface CrearCredencialesProps {
  onCrearCuenta: (contrasena: string) => void | Promise<void>
  onVolver: () => void
}

function CrearCredenciales({
  onCrearCuenta,
  onVolver,
}: CrearCredencialesProps) {
  const [contrasena, setContrasena] = useState('')
  const [confirmarContrasena, setConfirmarContrasena] =
    useState('')
  const [mostrarContrasena, setMostrarContrasena] =
    useState(false)
  const [mostrarConfirmacion, setMostrarConfirmacion] =
    useState(false)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const { errores, mostrarErrores, limpiarError, describirCampo } =
    useErroresCampos<'registro-contrasena' | 'confirmar-contrasena'>()

  const requisitos = [
    { texto: 'De 8 a 72 caracteres', cumple: contrasena.length >= 8 && contrasena.length <= 72 },
    { texto: 'Una letra mayúscula', cumple: /[A-Z]/.test(contrasena) },
    { texto: 'Una letra minúscula', cumple: /[a-z]/.test(contrasena) },
    { texto: 'Un número', cumple: /\d/.test(contrasena) },
  ]

  const crearCuenta = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()
    if (enviando) return
    setError('')

    if (mostrarErrores({
      'registro-contrasena': !contrasena
        ? 'Ingresa una contraseña.'
        : requisitos.every(requisito => requisito.cumple)
          ? undefined
          : 'Completa los requisitos de la contraseña.',
      'confirmar-contrasena': !confirmarContrasena
        ? 'Repite tu contraseña.'
        : contrasena !== confirmarContrasena ? 'Las contraseñas no coinciden.' : undefined,
    })) return

    setEnviando(true)

    try {
      await onCrearCuenta(contrasena)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar el registro.'
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <div className="register-progress">
        <div className="register-progress-number">
          3
        </div>

        <div>
          <span>Paso 3 de 4</span>
          <p>Seguridad de la cuenta</p>
        </div>
      </div>

      <div className="register-heading">
        <h1 id="titulo-paso-registro" tabIndex={-1}>Crea tu contraseña</h1>

        <p>
          Protege tu cuenta MiDoc. Después te
          enviaremos un enlace para confirmar tu correo.
        </p>
      </div>

      <div className="credentials-verified">
        <div className="credentials-verified-icon">
          <ShieldCheck size={20} />
        </div>

        <div>
          <strong>Registro protegido</strong>
          <span>
            Tu contraseña será gestionada de forma
            segura mediante Supabase Auth.
          </span>
        </div>
      </div>

      <form
        className="register-form"
        onSubmit={crearCuenta}
        noValidate
      >
        <div className="register-form-group">
          <label htmlFor="registro-contrasena">
            Contraseña
          </label>

          <div className="register-input">
            <LockKeyhole size={20} />

            <input
              id="registro-contrasena"
              name="contrasena"
              type={mostrarContrasena ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Crea una contraseña"
              value={contrasena}
              disabled={enviando}
              required
              {...describirCampo('registro-contrasena', 'requisitos-registro')}
              onChange={(event) => {
                setContrasena(event.target.value)
                limpiarError('registro-contrasena')
                limpiarError('confirmar-contrasena')
                setError('')
              }}
            />

            <button
              type="button"
              className="credentials-eye"
              onClick={() =>
                setMostrarContrasena(!mostrarContrasena)
              }
              aria-label="Mostrar contraseña"
              aria-pressed={mostrarContrasena}
              disabled={enviando}
            >
              {mostrarContrasena ? (
                <EyeOff size={19} />
              ) : (
                <Eye size={19} />
              )}
            </button>
          </div>
          <ErrorCampo campo="registro-contrasena" mensaje={errores['registro-contrasena']} />
        </div>

        <div className="register-form-group">
          <label htmlFor="confirmar-contrasena">
            Confirmar contraseña
          </label>

          <div className="register-input">
            <LockKeyhole size={20} />

            <input
              id="confirmar-contrasena"
              name="confirmacion"
              type={mostrarConfirmacion ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Repite tu contraseña"
              value={confirmarContrasena}
              disabled={enviando}
              required
              {...describirCampo('confirmar-contrasena')}
              onChange={(event) => {
                setConfirmarContrasena(event.target.value)
                limpiarError('confirmar-contrasena')
                setError('')
              }}
            />

            <button
              type="button"
              className="credentials-eye"
              onClick={() =>
                setMostrarConfirmacion(!mostrarConfirmacion)
              }
              aria-label="Mostrar confirmación de contraseña"
              aria-pressed={mostrarConfirmacion}
              disabled={enviando}
            >
              {mostrarConfirmacion ? (
                <EyeOff size={19} />
              ) : (
                <Eye size={19} />
              )}
            </button>
          </div>
          <ErrorCampo campo="confirmar-contrasena" mensaje={errores['confirmar-contrasena']} />
        </div>

        <div className="credentials-requirements" id="requisitos-registro">
          <p>Tu contraseña debe contener:</p>

          {requisitos.map(({ texto, cumple }) => (
            <div key={texto} className={cumple ? 'requirement-ok' : ''}>
              {cumple ? <Check size={14} aria-hidden /> : <Circle size={14} aria-hidden />}
              <span className="solo-lectores">{cumple ? 'Cumplido: ' : 'Pendiente: '}</span>
              {texto}
            </div>
          ))}
        </div>

        {error && (
          <p className="aviso-error" role="alert">
            {error}
          </p>
        )}

        <div className="register-actions">
          <button
            type="button"
            className="register-secondary"
            onClick={onVolver}
            disabled={enviando}
          >
            <ArrowLeft size={18} />
            Volver
          </button>

          <button
            type="submit"
            className="register-continue"
            disabled={enviando}
          >
            {enviando
              ? 'Enviando confirmación...'
              : 'Continuar'}
            <ArrowRight size={19} />
          </button>
        </div>
      </form>
    </>
  )
}

export default CrearCredenciales
