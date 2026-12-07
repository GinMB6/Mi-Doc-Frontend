export type Rol =
  | 'ADMINISTRADOR'
  | 'DOCTOR'
  | 'RECEPCION'
  | 'PROMOTOR_BCP'
  | 'CLIENTE'

export interface UsuarioSesion {
  idUsuario: number
  dni: string
  nombres: string
  apellidos: string
  rol: Rol
  perfiles: Rol[]
}

export interface SesionMiDoc {
  accessToken: string
  refreshToken: string
  usuario: UsuarioSesion
}

export const API_URL = (
  import.meta.env.VITE_API_URL ??
  'http://localhost:5000'
).replace(/\/+$/, '')

export class ApiError extends Error {
  readonly status: number

  constructor(mensaje: string, status: number) {
    super(mensaje)
    this.name = 'ApiError'
    this.status = status
  }
}

export function obtenerSesion(): SesionMiDoc | null {
  try {
    const guardado =
      sessionStorage.getItem('midoc_auth')

    if (!guardado) return null

    const sesion = JSON.parse(guardado) as SesionMiDoc

    if (
      typeof sesion.accessToken !== 'string' ||
      !sesion.accessToken ||
      !sesion.usuario ||
      !Array.isArray(sesion.usuario.perfiles)
    ) {
      return null
    }

    return sesion
  } catch {
    return null
  }
}

export function guardarSesion(
  sesion: SesionMiDoc
): void {
  sessionStorage.setItem(
    'midoc_auth',
    JSON.stringify(sesion)
  )
}

export function cerrarSesion(): void {
  sessionStorage.removeItem('midoc_auth')
  sessionStorage.removeItem('midoc_perfil_activo')
}

interface OpcionesApi extends RequestInit {
  autenticado?: boolean
}

export async function api<T>(
  ruta: string,
  opciones: OpcionesApi = {}
): Promise<T> {
  const {
    autenticado = true,
    ...configuracion
  } = opciones

  if (!ruta.startsWith('/api/')) {
    throw new Error('Ruta de API no válida.')
  }

  const headers = new Headers(
    configuracion.headers
  )

  headers.set('Accept', 'application/json')

  if (
    configuracion.body &&
    !(configuracion.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set(
      'Content-Type',
      'application/json'
    )
  }

  if (autenticado) {
    const sesion = obtenerSesion()

    if (!sesion) {
      cerrarSesion()
      window.location.replace('/login')

      throw new ApiError(
        'Debes iniciar sesión.',
        401
      )
    }

    headers.set(
      'Authorization',
      `Bearer ${sesion.accessToken}`
    )
  }

  let respuesta: Response

  try {
    respuesta = await fetch(
      `${API_URL}${ruta}`,
      {
        ...configuracion,
        headers,
      }
    )
  } catch (error) {
    if (
      error instanceof Error &&
      error.name === 'AbortError'
    ) {
      throw error
    }

    throw new ApiError(
      'No se pudo conectar con MiDoc.',
      0
    )
  }

  const datos = await respuesta
    .json()
    .catch(() => null)

  if (!respuesta.ok) {
    if (
      respuesta.status === 401 &&
      autenticado
    ) {
      cerrarSesion()
      window.location.replace('/login')
    }

    const mensaje =
      datos?.error ??
      datos?.mensaje ??
      'No se pudo completar la operación.'

    throw new ApiError(
      typeof mensaje === 'string'
        ? mensaje
        : 'No se pudo completar la operación.',
      respuesta.status
    )
  }

  return datos as T
}

export function apiGet<T>(
  ruta: string,
  signal?: AbortSignal
): Promise<T> {
  return api<T>(ruta, {
    method: 'GET',
    signal,
  })
}

export function apiPost<T>(
  ruta: string,
  datos: unknown,
  autenticado = true
): Promise<T> {
  return api<T>(ruta, {
    method: 'POST',
    body: JSON.stringify(datos),
    autenticado,
  })
}

export function apiFormulario<T>(
  ruta: string,
  formulario: FormData
): Promise<T> {
  return api<T>(ruta, {
    method: 'POST',
    body: formulario,
  })
}