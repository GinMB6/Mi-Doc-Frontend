import type {
  ConfiguracionRegistro,
  CrearCuentaRequest,
  CrearCuentaResponse,
  DatosClienteRegistro,
  IniciarRegistroRequest,
  IniciarRegistroResponse,
  ValidarDniRequest,
  ValidarDniResponse,
} from '../types/registro'

const urlApi = (import.meta.env.VITE_API_URL ?? 'http://localhost:5000').replace(/\/+$/, '')
const claveRegistro = 'midoc_registro_pendiente'
const duracionRegistro = 30 * 60 * 1000

async function solicitar<T>(ruta: string, opciones: RequestInit): Promise<T> {
  const respuesta = await fetch(`${urlApi}/api/auth/registro/${ruta}`, opciones)
  const resultado = await respuesta.json().catch(() => null)
  if (!respuesta.ok || !resultado) {
    throw new Error(resultado?.error || resultado?.mensaje || 'No se pudo completar la solicitud en MiDoc.')
  }
  return resultado as T
}

function enviar<T>(ruta: string, datos: unknown) {
  return solicitar<T>(ruta, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos),
  })
}

export function consultarConfiguracionRegistro(signal: AbortSignal) {
  return solicitar<ConfiguracionRegistro>('configuracion', { signal })
}

export function validarDniRegistro(datos: ValidarDniRequest) {
  return enviar<ValidarDniResponse>('validar-dni', datos)
}

export function iniciarRegistro(datos: IniciarRegistroRequest) {
  return enviar<IniciarRegistroResponse>('enviar-codigo', datos)
}

export function crearCuentaRegistro(datos: CrearCuentaRequest) {
  return enviar<CrearCuentaResponse>('crear-cuenta', datos)
}

export function guardarRegistro(datos: DatosClienteRegistro, confirmacionEnviada = false) {
  localStorage.setItem(claveRegistro, JSON.stringify({
    datos,
    vence: Date.now() + duracionRegistro,
    confirmacionEnviada,
  }))
}

export function quitarRegistro() {
  localStorage.removeItem(claveRegistro)
}

export function leerRegistro(): { datos: DatosClienteRegistro, confirmacionEnviada: boolean } | null {
  try {
    const guardado = localStorage.getItem(claveRegistro)
    if (!guardado) return null

    const { datos, vence, confirmacionEnviada } = JSON.parse(guardado)
    if (datos?.dni && datos?.correo && Number.isFinite(vence) && vence > Date.now()) {
      return { datos, confirmacionEnviada: confirmacionEnviada === true }
    }
    quitarRegistro()
  } catch {
    // El registro se puede iniciar nuevamente si el almacenamiento local falla.
  }
  return null
}
