
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  HeartPulse,
  MailCheck,
  ShieldCheck,
  LockKeyhole,
  Eye,
  EyeOff,
} from 'lucide-react'

import ValidarDni from '../components/registro/ValidarDni'
import DatosCliente from '../components/registro/DatosCliente'
import CrearCredenciales from '../components/registro/CrearCredenciales'

import {
  enviarCodigoVerificacion,
} from '../../services/registroService'

import {
  recuperarRegistro,
  guardarRegistro,
  obtenerRegistroPendiente,
  eliminarRegistro,
  procesarConfirmacionRegistro,
  hayConfirmacionRegistro,
} from '../../services/recuperarRegistroService'

import type { DatosClienteRegistro } from '../../types/registro'

import { enfocarElemento } from '../../ui/useErroresCampos'
import '../styles/RegistroPage.css'

type PasoRegistro =
  | 'VALIDAR_DNI'
  | 'VALIDANDO_ENLACE'
  | 'DATOS_CLIENTE'
  | 'CREAR_CREDENCIALES'
  | 'VERIFICAR_CORREO'
  | 'RECUPERAR_REGISTRO'
  | 'FINALIZADO'

function RegistroPage() {
  const navigate = useNavigate()
  const [pendienteInicial] = useState(obtenerRegistroPendiente)

  const [paso, setPaso] = useState<PasoRegistro>(() => {
    if (hayConfirmacionRegistro()) return 'VALIDANDO_ENLACE'
    return pendienteInicial ? 'VERIFICAR_CORREO' : 'VALIDAR_DNI'
  })

  const [dniRegistro, setDniRegistro] = useState(pendienteInicial?.dni ?? '')
  const [datosCliente, setDatosCliente] =
    useState<DatosClienteRegistro | null>(pendienteInicial)

  const [contrasenaRecuperacion, setContrasenaRecuperacion] =
    useState('')

  const [mostrarContrasena, setMostrarContrasena] =
    useState(false)

  const [cargando, setCargando] = useState(paso === 'VALIDANDO_ENLACE')
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const ocupado = useRef(cargando)
  const pasoAnterior = useRef(paso)

  useEffect(() => {
    if (pasoAnterior.current !== paso) {
      pasoAnterior.current = paso
      enfocarElemento('titulo-paso-registro')
    }
  }, [paso])

  useEffect(() => {
    let vigente = true
    const confirmacion = procesarConfirmacionRegistro()
    if (confirmacion) {
      void confirmacion.then(resultado => {
        if (!vigente) return
        setMensaje(resultado)
        setPaso('FINALIZADO')
      }).catch(err => {
        if (!vigente) return
        setError(err instanceof Error ? err.message : 'No se pudo completar el registro.')
        setPaso(pendienteInicial ? 'RECUPERAR_REGISTRO' : 'VALIDAR_DNI')
      }).finally(() => {
        if (vigente) {
          ocupado.current = false
          setCargando(false)
        }
      })
    }
    return () => { vigente = false }
  }, [pendienteInicial])

  const manejarDniValidado = (dni: string) => {
    setDniRegistro(dni)
    setDatosCliente(anterior => anterior?.dni === dni ? anterior : null)
    setError('')
    setPaso('DATOS_CLIENTE')
  }

  const manejarDatosCliente = (
    datos: DatosClienteRegistro
  ) => {
    setDatosCliente(datos)
    setError('')
    setPaso('CREAR_CREDENCIALES')
  }

  const manejarCrearCuenta = async (
    contrasena: string
  ) => {
    if (ocupado.current) return
    if (!datosCliente) {
      setError('Completa primero tus datos personales.')
      return
    }

    ocupado.current = true
    setCargando(true)
    setError('')

    try {
      guardarRegistro(datosCliente)

      const respuesta =
        await enviarCodigoVerificacion({
          correo: datosCliente.correo,
          contrasena,
        })

      setMensaje(respuesta.mensaje)
      setPaso('VERIFICAR_CORREO')
    } catch (err) {
      eliminarRegistro()

      const mensajeError =
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar el registro.'

      throw new Error(mensajeError, { cause: err })
    } finally {
      ocupado.current = false
      setCargando(false)
    }
  }

  const manejarRecuperacion = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()
    if (ocupado.current) return

    if (!contrasenaRecuperacion) {
      setError('Ingresa tu contraseña.')
      return
    }

    setError('')
    ocupado.current = true
    setCargando(true)

    try {
      const resultado = await recuperarRegistro(
        contrasenaRecuperacion
      )

      setContrasenaRecuperacion('')
      setMensaje(resultado)
      setPaso('FINALIZADO')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo recuperar el registro.'
      )
    } finally {
      ocupado.current = false
      setCargando(false)
    }
  }

  return (
    <main className="register-page">
      <section className="register-card">
        <button
          type="button"
          className="register-back"
          disabled={cargando}
          onClick={() => navigate('/login')}
        >
          <ArrowLeft size={18} />
          Volver al inicio de sesión
        </button>

        <div className="register-brand">
          <div className="register-brand-icon">
            <HeartPulse size={29} />
          </div>

          <div>
            <div className="register-brand-name">
              Mi<span>Doc</span>
            </div>
            <p>Tu salud, más cerca de ti</p>
          </div>
        </div>

        {error && (
          <p className="aviso-error" role="alert">
            {error}
          </p>
        )}

        {paso === 'VALIDANDO_ENLACE' && (
          <div className="register-heading">
            <h1 id="titulo-paso-registro" tabIndex={-1}>Verificando tu correo</h1>
            <p role="status">Estamos comprobando el enlace de confirmación.</p>
          </div>
        )}

        {paso === 'VALIDAR_DNI' && (
          <ValidarDni
            dniInicial={dniRegistro}
            onDniValidado={manejarDniValidado}
          />
        )}

        {paso === 'DATOS_CLIENTE' && (
          <DatosCliente
            dni={dniRegistro}
            borrador={datosCliente}
            onContinuar={manejarDatosCliente}
            onVolver={(datos) => {
              setDatosCliente(datos)
              setPaso('VALIDAR_DNI')
            }}
          />
        )}

        {paso === 'CREAR_CREDENCIALES' && (
          <CrearCredenciales
            onCrearCuenta={manejarCrearCuenta}
            onVolver={() => setPaso('DATOS_CLIENTE')}
          />
        )}

        {paso === 'VERIFICAR_CORREO' && (
          <div className="register-heading">
            <MailCheck size={44} />

            <h1 id="titulo-paso-registro" tabIndex={-1}>Verifica tu correo</h1>

            <p>
              {mensaje ||
                'Revisa tu correo y confirma tu cuenta MiDoc. Conserva abierta esta pestaña.'}
            </p>

            {datosCliente && (
              <p>
                Correo: {datosCliente.correo}
              </p>
            )}

            {cargando ? (
              <p>Activando tu cuenta...</p>
            ) : (
              <>
                <p>
                  Si abriste el enlace en otra pestaña, vuelve aquí. ¿Ya confirmaste tu correo, pero tu cuenta
                  todavía no se activó?
                </p>

                <button
                  type="button"
                  className="register-continue"
                  onClick={() => {
                    setError('')
                    setPaso('RECUPERAR_REGISTRO')
                  }}
                >
                  Ya confirmé mi correo
                </button>
              </>
            )}
          </div>
        )}

        {paso === 'RECUPERAR_REGISTRO' && (
          <>
            <div className="register-heading">
              <ShieldCheck size={44} />

              <h1 id="titulo-paso-registro" tabIndex={-1}>Completa tu registro</h1>

              <p>
                Si ya confirmaste tu correo, ingresa
                la contraseña que creaste para terminar
                de activar tu cuenta MiDoc.
              </p>
            </div>

            <form
              className="register-form"
              onSubmit={manejarRecuperacion}
            >
              <div className="register-form-group">
                <label htmlFor="recuperar-password">
                  Contraseña
                </label>

                <div className="register-input">
                  <LockKeyhole size={20} />

                  <input
                    id="recuperar-password"
                    type={
                      mostrarContrasena
                        ? 'text'
                        : 'password'
                    }
                    placeholder="Tu contraseña de MiDoc"
                    autoComplete="current-password"
                    value={contrasenaRecuperacion}
                    disabled={cargando}
                    onChange={(event) =>
                      setContrasenaRecuperacion(
                        event.target.value
                      )
                    }
                  />

                  <button
                    type="button"
                    className="credentials-eye"
                    onClick={() =>
                      setMostrarContrasena(!mostrarContrasena)
                    }
                    aria-label="Mostrar u ocultar contraseña"
                  >
                    {mostrarContrasena ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="register-continue"
                disabled={cargando}
              >
                {cargando
                  ? 'Activando cuenta...'
                  : 'Completar mi registro'}
              </button>
            </form>
          </>
        )}

        {paso === 'FINALIZADO' && (
          <div className="register-heading">
            <ShieldCheck size={44} />

            <h1 id="titulo-paso-registro" tabIndex={-1}>¡Cuenta creada correctamente!</h1>

            <p>{mensaje}</p>

            <button
              type="button"
              className="register-continue"
              disabled={cargando}
          onClick={() => navigate('/login')}
            >
              Iniciar sesión
            </button>
          </div>
        )}

        {paso !== 'FINALIZADO' && (
          <div className="register-login">
            <span>¿Ya tienes una cuenta?</span>

            <button
              type="button"
              disabled={cargando}
          onClick={() => navigate('/login')}
            >
              Iniciar sesión
            </button>
          </div>
        )}
      </section>

      <section className="register-visual">
        <div className="register-visual-overlay" />

        <div className="register-visual-content">
          <div className="register-visual-badge">
            <ShieldCheck size={19} />
            Registro seguro
          </div>

          <h2>
            Tu salud,
            <br />
            nuestra prioridad.
          </h2>

          <p>
            Regístrate para gestionar tus consultas
            y citas médicas desde MiDoc.
          </p>

          <div className="register-visual-note">
            <span>01</span>
            <div>
              <strong>Identifícate</strong>
              <p>Ingresa tu DNI.</p>
            </div>
          </div>

          <div className="register-visual-note">
            <span>02</span>
            <div>
              <strong>Completa tus datos</strong>
              <p>Registra tu información personal.</p>
            </div>
          </div>

          <div className="register-visual-note">
            <span>03</span>
            <div>
              <strong>Confirma tu correo</strong>
              <p>Activa tu cuenta mediante el enlace.</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

export default RegistroPage
