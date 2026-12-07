import { useState } from 'react'
import {
  ArrowRight,
  ShieldCheck,
  UserRound,
} from 'lucide-react'

import { validarDniRegistro } from '../../../services/registroService'
import type {
  ValidarDniResponse,
} from '../../../types/registro'
import ErrorCampo from '../../../ui/ErrorCampo'
import { useErroresCampos } from '../../../ui/useErroresCampos'

interface ValidarDniProps {
  dniInicial: string
  onDniValidado: (
    dni: string,
    resultado: ValidarDniResponse
  ) => void
}

function ValidarDni({
  dniInicial,
  onDniValidado,
}: ValidarDniProps) {
  const [dni, setDni] = useState(dniInicial)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const { errores, mostrarErrores, limpiarError, describirCampo } =
    useErroresCampos<'registro-dni'>()

  const validarDni = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()
    if (cargando) return
    setError('')

    if (mostrarErrores({
      'registro-dni': /^\d{8}$/.test(dni) ? undefined : 'Ingresa los 8 dígitos de tu DNI.',
    })) return

    try {
      setCargando(true)

      const resultado = await validarDniRegistro({
        dni,
      })

      onDniValidado(dni, resultado)
    } catch {
      setError(
        'No pudimos validar tu DNI en este momento. Inténtalo nuevamente.'
      )
    } finally {
      setCargando(false)
    }
  }

  return (
    <>
      <div className="register-progress">
        <div className="register-progress-number">
          1
        </div>

        <div>
          <span>Paso 1 de 4</span>
          <p>Identificación</p>
        </div>
      </div>

      <div className="register-heading">
        <h1 id="titulo-paso-registro" tabIndex={-1}>Crea tu cuenta</h1>

        <p>
          Primero necesitamos verificar si ya tienes
          información registrada en MiDoc.
        </p>
      </div>

      <form
        className="register-form"
        onSubmit={validarDni}
        noValidate
      >
        <div className="register-form-group">
          <label htmlFor="registro-dni">
            DNI
          </label>

          <div className="register-input">
            <UserRound size={20} />

            <input
              id="registro-dni"
              name="dni"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={8}
              placeholder="Ingresa tu DNI"
              value={dni}
              disabled={cargando}
              required
              {...describirCampo('registro-dni')}
              onChange={(event) => {
                setDni(
                  event.target.value.replace(/\D/g, '')
                )

                limpiarError('registro-dni')
                setError('')
              }}
            />
          </div>

          <ErrorCampo campo="registro-dni" mensaje={errores['registro-dni']} />
        </div>

        {error && <p className="aviso-error" role="alert">{error}</p>}

        <button
          type="submit"
          className="register-continue"
          disabled={cargando}
        >
          {cargando
            ? 'Verificando...'
            : 'Continuar'}

          {!cargando && (
            <ArrowRight size={19} />
          )}
        </button>
      </form>

      <div className="register-info">
        <ShieldCheck size={19} />

        <p>
          Usaremos tu DNI únicamente para comprobar
          si ya existe información asociada a ti en
          MiDoc.
        </p>
      </div>
    </>
  )
}

export default ValidarDni
