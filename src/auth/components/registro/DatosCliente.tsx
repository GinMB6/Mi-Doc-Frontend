import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Mail,
  Phone,
  UserRound,
} from 'lucide-react'

import { evaluarDatosCliente } from '../../../services/registroService'
import type { DatosClienteRegistro } from '../../../types/registro'
import ErrorCampo from '../../../ui/ErrorCampo'
import { useErroresCampos } from '../../../ui/useErroresCampos'

type Campo = 'registro-nombres' | 'registro-apellidos' | 'registro-telefono'
  | 'registro-fecha' | 'registro-correo'

interface DatosClienteProps {
  dni: string
  borrador: DatosClienteRegistro | null
  onContinuar: (datos: DatosClienteRegistro) => void
  onVolver: (datos: DatosClienteRegistro) => void
}

function DatosCliente({
  dni,
  borrador,
  onContinuar,
  onVolver,
}: DatosClienteProps) {
  const [nombres, setNombres] = useState(borrador?.nombres ?? '')
  const [apellidos, setApellidos] = useState(borrador?.apellidos ?? '')
  const [telefono, setTelefono] = useState(borrador?.telefono ?? '')
  const [correo, setCorreo] = useState(borrador?.correo ?? '')
  const [fechaNacimiento, setFechaNacimiento] =
    useState(borrador?.fechaNacimiento ?? '')

  const { errores, mostrarErrores, limpiarError, describirCampo } = useErroresCampos<Campo>()
  const datos = { dni, nombres, apellidos, telefono, correo, fechaNacimiento }

  const continuar = (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()
    const { datosNormalizados, errores: erroresValidacion } = evaluarDatosCliente(datos)

    if (mostrarErrores({
      'registro-nombres': nombres.trim() ? erroresValidacion.nombres : 'Ingresa tus nombres.',
      'registro-apellidos': apellidos.trim() ? erroresValidacion.apellidos : 'Ingresa tus apellidos.',
      'registro-telefono': erroresValidacion.telefono
        ? 'Ingresa un celular peruano de 9 dígitos que empiece con 9.'
        : undefined,
      'registro-fecha': fechaNacimiento
        ? erroresValidacion.fechaNacimiento
        : 'Ingresa tu fecha de nacimiento.',
      'registro-correo': correo.trim() ? erroresValidacion.correo : 'Ingresa tu correo electrónico.',
    })) return

    onContinuar(datosNormalizados)
  }

  return (
    <>
      <div className="register-progress">
        <div className="register-progress-number">
          2
        </div>

        <div>
          <span>Paso 2 de 4</span>
          <p>Datos personales</p>
        </div>
      </div>

      <div className="register-heading">
        <h1 id="titulo-paso-registro" tabIndex={-1}>Cuéntanos sobre ti</h1>

        <p>
          No encontramos información previa asociada
          a tu DNI. Completa tus datos para crear tu
          cuenta MiDoc.
        </p>
      </div>

      <form
        className="register-form"
        onSubmit={continuar}
        noValidate
      >
        <div className="register-form-group">
          <label htmlFor="registro-dni-verificado">DNI</label>

          <div className="register-input register-input-disabled">
            <UserRound size={20} />

            <input
              id="registro-dni-verificado"
              type="text"
              value={dni}
              disabled
            />
          </div>
        </div>

        <div className="register-form-row">
          <div className="register-form-group">
            <label htmlFor="registro-nombres">
              Nombres
            </label>

            <div className="register-input">
              <UserRound size={20} />

              <input
                id="registro-nombres"
                name="nombres"
                type="text"
                autoComplete="given-name"
                placeholder="Tus nombres"
                value={nombres}
                required
                maxLength={100}
                {...describirCampo('registro-nombres')}
                onChange={(event) => {
                  setNombres(event.target.value)
                  limpiarError('registro-nombres')
                }}
              />
            </div>
            <ErrorCampo campo="registro-nombres" mensaje={errores['registro-nombres']} />
          </div>

          <div className="register-form-group">
            <label htmlFor="registro-apellidos">
              Apellidos
            </label>

            <div className="register-input">
              <UserRound size={20} />

              <input
                id="registro-apellidos"
                name="apellidos"
                type="text"
                autoComplete="family-name"
                placeholder="Tus apellidos"
                value={apellidos}
                required
                maxLength={100}
                {...describirCampo('registro-apellidos')}
                onChange={(event) => {
                  setApellidos(event.target.value)
                  limpiarError('registro-apellidos')
                }}
              />
            </div>
            <ErrorCampo campo="registro-apellidos" mensaje={errores['registro-apellidos']} />
          </div>
        </div>

        <div className="register-form-row">
          <div className="register-form-group">
            <label htmlFor="registro-telefono">
              Celular
            </label>

            <div className="register-input">
              <Phone size={20} />

              <input
                id="registro-telefono"
                name="telefono"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                maxLength={9}
                placeholder="987654321"
                value={telefono}
                required
                {...describirCampo('registro-telefono')}
                onChange={(event) => {
                  setTelefono(
                    event.target.value.replace(/\D/g, '')
                  )
                  limpiarError('registro-telefono')
                }}
              />
            </div>
            <ErrorCampo campo="registro-telefono" mensaje={errores['registro-telefono']} />
          </div>

          <div className="register-form-group">
            <label htmlFor="registro-fecha">
              Fecha de nacimiento
            </label>

            <div className="register-input">
              <CalendarDays size={20} />

              <input
                id="registro-fecha"
                name="fechaNacimiento"
                type="date"
                autoComplete="bday"
                value={fechaNacimiento}
                required
                {...describirCampo('registro-fecha')}
                onChange={(event) => {
                  setFechaNacimiento(event.target.value)
                  limpiarError('registro-fecha')
                }}
              />
            </div>
            <ErrorCampo campo="registro-fecha" mensaje={errores['registro-fecha']} />
          </div>
        </div>

        <div className="register-form-group">
          <label htmlFor="registro-correo">
            Correo electrónico
          </label>

          <div className="register-input">
            <Mail size={20} />

            <input
              id="registro-correo"
              name="correo"
              type="email"
              autoComplete="email"
              placeholder="correo@ejemplo.com"
              value={correo}
              required
              maxLength={254}
              {...describirCampo('registro-correo')}
              onChange={(event) => {
                setCorreo(event.target.value)
                limpiarError('registro-correo')
              }}
            />
          </div>
          <ErrorCampo campo="registro-correo" mensaje={errores['registro-correo']} />
        </div>

        <div className="register-actions">
          <button
            type="button"
            className="register-secondary"
            onClick={() => onVolver(datos)}
          >
            <ArrowLeft size={18} />
            Volver
          </button>

          <button
            type="submit"
            className="register-continue"
          >
            Continuar
            <ArrowRight size={19} />
          </button>
        </div>
      </form>
    </>
  )
}

export default DatosCliente
