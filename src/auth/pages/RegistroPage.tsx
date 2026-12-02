import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, HeartPulse, MailCheck, ShieldCheck } from 'lucide-react'

import ValidarDni from '../components/registro/ValidarDni'
import DatosCliente from '../components/registro/DatosCliente'
import CrearCredenciales from '../components/registro/CrearCredenciales'
import {
  consultarConfiguracionRegistro,
  crearCuentaRegistro,
  guardarRegistro,
  iniciarRegistro,
  leerRegistro,
  quitarRegistro,
} from '../../services/registroService'
import type { CrearCuentaRequest, DatosClienteRegistro } from '../../types/registro'
import '../styles/RegistroPage.css'

type PasoRegistro =
  | 'VALIDAR_DNI'
  | 'DATOS_CLIENTE'
  | 'CREAR_CREDENCIALES'
  | 'VERIFICAR_CORREO'
  | 'RECUPERAR_REGISTRO'
  | 'FINALIZADO'

function RegistroPage() {
  const navegar = useNavigate()
  const [pendiente] = useState(leerRegistro)
  const [datosCliente, setDatosCliente] = useState(pendiente?.datos ?? null)
  const [dni, setDni] = useState(datosCliente?.dni ?? '')
  const [paso, setPaso] = useState<PasoRegistro>(() => {
    if (!pendiente) return 'VALIDAR_DNI'
    return pendiente.confirmacionEnviada ? 'VERIFICAR_CORREO' : 'CREAR_CREDENCIALES'
  })
  const [requiereConfirmacion, setRequiereConfirmacion] = useState<boolean | null>(null)
  const totalPasos = requiereConfirmacion === false ? 3 : 4
  const [contrasena, setContrasena] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const confirmacionAtendida = useRef(false)

  const mostrarRegistroCompleto = useCallback(() => {
    quitarRegistro()
    setContrasena('')
    setMensaje('')
    setPaso('FINALIZADO')
  }, [])

  const finalizar = useCallback(async (solicitud: CrearCuentaRequest) => {
    setCargando(true)
    setError('')
    try {
      const resultado = await crearCuentaRegistro(solicitud)
      if (!resultado.creado) throw new Error(resultado.mensaje)

      mostrarRegistroCompleto()
    } catch (fallo) {
      setError(fallo instanceof Error ? fallo.message : 'No se pudo activar la cuenta.')
      setPaso('RECUPERAR_REGISTRO')
    } finally {
      setCargando(false)
    }
  }, [mostrarRegistroCompleto])

  useEffect(() => {
    const controlador = new AbortController()

    void consultarConfiguracionRegistro(controlador.signal).then((configuracion) => {
      if (controlador.signal.aborted) return
      const confirmarCorreo = configuracion.requiereConfirmacion !== false
      setRequiereConfirmacion(confirmarCorreo)
      if (!confirmarCorreo) {
        setPaso(actual => actual === 'VERIFICAR_CORREO' || actual === 'RECUPERAR_REGISTRO'
          ? 'CREAR_CREDENCIALES'
          : actual)
      }
    }).catch(() => {
      if (!controlador.signal.aborted) setRequiereConfirmacion(true)
    })

    return () => controlador.abort()
  }, [])

  useEffect(() => {
    if (requiereConfirmacion === null || confirmacionAtendida.current) return

    const fragmento = new URLSearchParams(window.location.hash.slice(1))
    const consulta = new URLSearchParams(window.location.search)
    const accessToken = fragmento.get('access_token')
    const tokenConfirmacion = fragmento.get('token_hash')
    const fallo = fragmento.has('error') || fragmento.has('error_description') ||
      consulta.has('error') || consulta.has('error_description')
    if (!accessToken && !tokenConfirmacion && !fallo) return

    confirmacionAtendida.current = true
    window.history.replaceState(window.history.state, '', window.location.pathname)
    if (!requiereConfirmacion) return

    const procesarEnlace = async () => {
      if (!datosCliente) {
        setError('No encontramos tu registro pendiente. Vuelve a ingresar tus datos en este navegador.')
      } else if (fallo) {
        setError('El enlace ya no está disponible. Si confirmaste tu correo, usa tu contraseña para completar el registro.')
        setPaso('RECUPERAR_REGISTRO')
      } else if (accessToken) {
        await finalizar({ accessToken, datosCliente })
      } else if (tokenConfirmacion) {
        await finalizar({ tokenConfirmacion, datosCliente })
      }
    }

    void procesarEnlace()
  }, [datosCliente, finalizar, requiereConfirmacion])

  function avanzar(pasoSiguiente: PasoRegistro) {
    setError('')
    setPaso(pasoSiguiente)
  }

  function manejarDni(dniValidado: string) {
    setDni(dniValidado)
    if (datosCliente?.dni !== dniValidado) setDatosCliente(null)
    avanzar('DATOS_CLIENTE')
  }

  function manejarDatos(datos: DatosClienteRegistro) {
    setDatosCliente(datos)
    avanzar('CREAR_CREDENCIALES')
  }

  async function solicitarRegistro(clave: string, confirmacion: string) {
    if (!datosCliente) throw new Error('Completa tus datos para continuar.')

    guardarRegistro(datosCliente)
    const respuesta = await iniciarRegistro({
      datosCliente,
      contrasena: clave,
      confirmacionContrasena: confirmacion,
    })

    if (respuesta.creado === true) {
      mostrarRegistroCompleto()
      return
    }

    guardarRegistro(datosCliente, true)
    setMensaje(respuesta.mensaje)
    avanzar('VERIFICAR_CORREO')
  }

  async function recuperar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (datosCliente && !cargando) {
      await finalizar({ contrasena, datosCliente })
    }
  }

  return (
    <main className="register-page">
      <section className="register-card">
        <button type="button" className="register-back" onClick={() => navegar('/login')}>
          <ArrowLeft size={18} />
          Volver al inicio de sesión
        </button>

        <div className="register-brand">
          <div className="register-brand-icon">
            <HeartPulse size={29} />
          </div>
          <div>
            <div className="register-brand-name">Mi<span>Doc</span></div>
            <p>Tu salud, más cerca de ti</p>
          </div>
        </div>

        {error && <p className="register-error" role="alert">{error}</p>}

        {paso === 'VALIDAR_DNI' && <ValidarDni totalPasos={totalPasos} onDniValidado={manejarDni} />}

        {paso === 'DATOS_CLIENTE' && (
          <DatosCliente
            dni={dni}
            totalPasos={totalPasos}
            datosGuardados={datosCliente}
            onContinuar={manejarDatos}
            onVolver={() => avanzar('VALIDAR_DNI')}
          />
        )}

        {paso === 'CREAR_CREDENCIALES' && (
          <CrearCredenciales
            totalPasos={totalPasos}
            onCrearCuenta={solicitarRegistro}
            onVolver={() => avanzar('DATOS_CLIENTE')}
          />
        )}

        {paso === 'VERIFICAR_CORREO' && (
          <div className="register-heading" aria-busy={cargando}>
            <MailCheck size={44} aria-hidden="true" />
            <h1>Verifica tu correo</h1>
            <p>{mensaje || 'Abre el enlace de confirmación para activar tu cuenta MiDoc.'}</p>
            <p><strong>{datosCliente?.correo}</strong></p>
            {cargando ? (
              <p role="status">Activando tu cuenta…</p>
            ) : (
              <div className="register-actions">
                <button type="button" className="register-secondary" onClick={() => avanzar('CREAR_CREDENCIALES')}>
                  Volver a la contraseña
                </button>
                <button type="button" className="register-continue" onClick={() => avanzar('RECUPERAR_REGISTRO')}>
                  Ya confirmé mi correo
                </button>
              </div>
            )}
          </div>
        )}

        {paso === 'RECUPERAR_REGISTRO' && (
          <>
            <div className="register-heading">
              <h1>Completa tu registro</h1>
              <p>Si ya confirmaste tu correo, ingresa la contraseña que creaste.</p>
            </div>
            <form className="register-form" onSubmit={recuperar}>
              <div className="register-form-group">
                <label htmlFor="recuperar-password">Contraseña</label>
                <div className="register-input">
                  <input
                    id="recuperar-password"
                    type="password"
                    autoComplete="current-password"
                    value={contrasena}
                    onChange={(evento) => setContrasena(evento.target.value)}
                    disabled={cargando}
                    required
                  />
                </div>
              </div>
              <div className="register-actions">
                <button
                  type="button"
                  className="register-secondary"
                  disabled={cargando}
                  onClick={() => avanzar('VERIFICAR_CORREO')}
                >
                  Volver
                </button>
                <button type="submit" className="register-continue" disabled={cargando}>
                  {cargando ? 'Activando cuenta…' : 'Completar mi registro'}
                </button>
              </div>
            </form>
          </>
        )}

        {paso === 'FINALIZADO' ? (
          <div className="register-heading">
            <ShieldCheck size={44} aria-hidden="true" />
            <h1>¡Cuenta creada correctamente!</h1>
            <button type="button" className="register-continue" onClick={() => navegar('/login')}>
              Iniciar sesión
            </button>
          </div>
        ) : (
          <div className="register-login">
            <span>¿Ya tienes una cuenta?</span>
            <button type="button" onClick={() => navegar('/login')}>Iniciar sesión</button>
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
          <h2>Tu salud,<br />nuestra prioridad.</h2>
          <p>Regístrate para gestionar tus consultas y citas médicas desde MiDoc.</p>
          <div className="register-visual-note">
            <span>01</span>
            <div><strong>Identifícate</strong><p>Ingresa tu DNI.</p></div>
          </div>
          <div className="register-visual-note">
            <span>02</span>
            <div><strong>Completa tus datos</strong><p>Registra tu información personal.</p></div>
          </div>
          <div className="register-visual-note">
            <span>03</span>
            {totalPasos === 3 ? (
              <div><strong>Crea tu contraseña</strong><p>Repítela para guardar tu cuenta.</p></div>
            ) : (
              <div><strong>Confirma tu correo</strong><p>Activa tu cuenta mediante el enlace.</p></div>
            )}
          </div>
        </div>
      </section>
    </main>
  )
}

export default RegistroPage
