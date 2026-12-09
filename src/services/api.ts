import { limpiarQueryCache } from './queryClient'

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

let renovacionPendiente:
  Promise<SesionMiDoc> | null = null

let versionSesion = 0
let idSesionLocal = 0

export function invalidarContextoPerfil(): void {
  idSesionLocal += 1
}

export function contextoSesion(): string {
  const usuario = obtenerSesion()?.usuario
  return JSON.stringify([idSesionLocal, usuario?.idUsuario, usuario?.rol,
    sessionStorage.getItem('midoc_perfil_activo') ?? usuario?.rol])
}

const ROLES_VALIDOS: Rol[] = [
  'ADMINISTRADOR',
  'DOCTOR',
  'RECEPCION',
  'PROMOTOR_BCP',
  'CLIENTE',
]

function esSesionValida(
  datos: unknown
): datos is SesionMiDoc {
  if (!datos || typeof datos !== 'object') {
    return false
  }

  const sesion = datos as SesionMiDoc

  return (
    typeof sesion.accessToken === 'string' &&
    sesion.accessToken.length > 0 &&
    typeof sesion.refreshToken === 'string' &&
    sesion.refreshToken.length > 0 &&
    !!sesion.usuario &&
    Number.isInteger(sesion.usuario.idUsuario) &&
    sesion.usuario.idUsuario > 0 &&
    ROLES_VALIDOS.includes(sesion.usuario.rol) &&
    Array.isArray(sesion.usuario.perfiles) &&
    sesion.usuario.perfiles.every(
      perfil => ROLES_VALIDOS.includes(perfil)
    ) &&
    sesion.usuario.perfiles.includes(
      sesion.usuario.rol
    )
  )
}

export function obtenerSesion(): SesionMiDoc | null {
  try {
    const guardado =
      sessionStorage.getItem('midoc_auth')

    if (!guardado) return null

    const sesion: unknown = JSON.parse(guardado)

    return esSesionValida(sesion)
      ? sesion
      : null
  } catch {
    return null
  }
}

export function guardarSesion(
  sesion: SesionMiDoc
): void {
  if (!esSesionValida(sesion)) {
    throw new ApiError(
      'La sesión recibida no es válida.',
      401
    )
  }

  const anterior = obtenerSesion()?.usuario
  if (!anterior || anterior.idUsuario !== sesion.usuario.idUsuario ||
      anterior.rol !== sesion.usuario.rol ||
      anterior.perfiles.join(',') !== sesion.usuario.perfiles.join(',')) {
    idSesionLocal += 1
    limpiarQueryCache()
  }
  versionSesion += 1

  sessionStorage.setItem(
    'midoc_auth',
    JSON.stringify(sesion)
  )

  const perfilActivo = sessionStorage.getItem(
    'midoc_perfil_activo'
  )

  if (
    perfilActivo &&
    !sesion.usuario.perfiles.includes(
      perfilActivo as Rol
    )
  ) {
    sessionStorage.removeItem(
      'midoc_perfil_activo'
    )
  }
}

export function cerrarSesion(): void {
  versionSesion += 1
  idSesionLocal += 1
  limpiarQueryCache()

  renovacionPendiente = null

  sessionStorage.removeItem('midoc_auth')
  sessionStorage.removeItem('midoc_perfil_activo')
}

function redirigirLogin(): void {
  cerrarSesion()

  if (window.location.pathname !== '/login') {
    window.location.replace('/login')
  }
}

function tokenPorExpirar(
  token: string
): boolean {
  try {
    const partes = token.split('.')

    if (partes.length !== 3) {
      return true
    }

    const contenido = partes[1]
      .replace(/-/g, '+')
      .replace(/_/g, '/')

    const normalizado = contenido.padEnd(
      Math.ceil(contenido.length / 4) * 4,
      '='
    )

    const payload = JSON.parse(
      window.atob(normalizado)
    )

    if (typeof payload.exp !== 'number') {
      return true
    }

    const ahora = Math.floor(
      Date.now() / 1000
    )

    return payload.exp <= ahora + 30
  } catch {
    return true
  }
}

// Instrumentación de rendimiento (solo desarrollo).
function registrarTiempo(
  operacion: string,
  inicio: number,
  detalle: Record<string, string | number> = {}
): void {
  if (!import.meta.env.DEV) return

  console.info(`[MiDoc rendimiento] ${operacion}`, {
    ...detalle,
    ms: Number((performance.now() - inicio).toFixed(2)),
  })
}

async function medirOperacion<T>(
  nombre: string,
  ejecutar: () => Promise<T>
): Promise<T> {
  const inicio = performance.now()
  try {
    return await ejecutar()
  } finally {
    registrarTiempo(nombre, inicio)
  }
}

function rutaSegura(ruta: string): string {
  // Solo conservar segmentos estáticos conocidos.
  const permitidos = new Set([
    'api', 'auth', 'admin', 'cliente', 'promotor', 'recepcion',
    'doctor', 'cuentas', 'dashboard', 'usuarios', 'doctores',
    'horarios', 'especialidades', 'sedes', 'citas', 'consultas',
    'compras', 'clientes', 'personal', 'historial', 'pagos',
    'login', 'logout', 'refresh', 'perfil', 'disponibilidad',
    'registro', 'recuperar', 'health', 'voucher',
  ])
  return ruta.split('?')[0].split('#')[0].split('/')
    .map(segmento => !segmento || permitidos.has(segmento)
      ? segmento : ':parametro').join('/')
}

async function ejecutarFetch(
  ruta: string,
  configuracion: RequestInit
): Promise<Response> {
  const inicio = performance.now()
  const detalle = {
    metodo: configuracion.method ?? 'GET',
    ruta: rutaSegura(ruta),
  }
  try {
    const respuesta = await fetch(
      `${API_URL}${ruta}`,
      configuracion
    )
    const timing = respuesta.headers.get('Server-Timing') ?? ''
    const total = /(?:^|,)\s*total;dur=(\d+(?:\.\d+)?)/.exec(timing)
    registrarTiempo('HTTP', inicio, {
      ...detalle,
      estado: respuesta.status,
      backendMs: total ? Number(total[1]) : 'no disponible',
    })
    return respuesta
  } catch (error) {
    registrarTiempo('HTTP fallido', inicio, detalle)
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
}

export async function renovarSesion():
  Promise<SesionMiDoc> {

  if (renovacionPendiente) {
    return renovacionPendiente
  }

  const sesionActual = obtenerSesion()

  if (!sesionActual?.refreshToken) {
    redirigirLogin()

    throw new ApiError(
      'Tu sesión ha expirado.',
      401
    )
  }

  const versionInicial = versionSesion

  const tarea = medirOperacion("Renovación", async (): Promise<SesionMiDoc> => {
    const respuesta = await ejecutarFetch(
      '/api/auth/refresh',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          refreshToken: sesionActual.refreshToken,
        }),
        cache: 'no-store',
      }
    )

    const datos: unknown = await medirOperacion(
      "JSON refresh",
      () => respuesta.json().catch(() => null)
    )

    if (versionSesion !== versionInicial) {
      throw new ApiError(
        'La sesión ha cambiado.',
        401
      )
    }

    if (!respuesta.ok) {
      if (
        respuesta.status === 400 ||
        respuesta.status === 401 ||
        respuesta.status === 403
      ) {
        redirigirLogin()

        throw new ApiError(
          'Tu sesión ha expirado.',
          401
        )
      }

      throw new ApiError(
        'No se pudo renovar la sesión.',
        respuesta.status
      )
    }

    if (
      !esSesionValida(datos) ||
      datos.usuario.idUsuario !==
        sesionActual.usuario.idUsuario
    ) {
      redirigirLogin()

      throw new ApiError(
        'La sesión recibida no es válida.',
        401
      )
    }

    guardarSesion(datos)

    return datos
  })

  renovacionPendiente = tarea

  try {
    return await tarea
  } finally {
    if (renovacionPendiente === tarea) {
      renovacionPendiente = null
    }
  }
}

interface OpcionesApi extends RequestInit {
  autenticado?: boolean
}

export async function api<T>(
  ruta: string,
  opciones: OpcionesApi = {}
): Promise<T> {
  return medirOperacion(
    `TOTAL ${opciones.method ?? 'GET'} ${rutaSegura(ruta)}`,
    () => ejecutarApi<T>(ruta, opciones)
  )
}

async function ejecutarApi<T>(
  ruta: string,
  opciones: OpcionesApi
): Promise<T> {
  const {
    autenticado = true,
    ...configuracion
  } = opciones

  if (!ruta.startsWith('/api/')) {
    throw new Error(
      'Ruta de API no válida.'
    )
  }

  const headers = new Headers(
    configuracion.headers
  )

  headers.set(
    'Accept',
    'application/json'
  )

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

  const contextoInicial = contextoSesion()
  const verificarContexto = () => {
    if (autenticado && contextoInicial !== contextoSesion()) {
      throw new ApiError('La sesión o el perfil ha cambiado.', 401)
    }
  }
  let tokenUtilizado: string | null = null
  let idUsuarioInicial: number | null = null

  if (autenticado) {
    let sesion = obtenerSesion()

    if (!sesion) {
      redirigirLogin()

      throw new ApiError(
        'Debes iniciar sesión.',
        401
      )
    }

    idUsuarioInicial = sesion.usuario.idUsuario

    if (tokenPorExpirar(sesion.accessToken)) {
      sesion = await renovarSesion()
    }

    verificarContexto()
    const perfil = sessionStorage.getItem('midoc_perfil_activo')
    if (perfil && sesion.usuario.perfiles.includes(perfil as Rol)) {
      headers.set('X-MiDoc-Perfil', perfil)
    }
    tokenUtilizado = sesion.accessToken

    headers.set(
      'Authorization',
      `Bearer ${tokenUtilizado}`
    )
  }

  let respuesta = await ejecutarFetch(
    ruta,
    {
      ...configuracion,
      headers,
    }
  )

  verificarContexto()

  if (
    respuesta.status === 401 &&
    autenticado
  ) {
    const sesionActual = obtenerSesion()

    if (
      !sesionActual ||
      sesionActual.usuario.idUsuario !==
        idUsuarioInicial
    ) {
      throw new ApiError(
        'La sesión ha cambiado.',
        401
      )
    }

    const sesionRenovada =
      sesionActual.accessToken !== tokenUtilizado
        ? sesionActual
        : await renovarSesion()

    verificarContexto()
    headers.set(
      'Authorization',
      `Bearer ${sesionRenovada.accessToken}`
    )

    respuesta = await ejecutarFetch(
      ruta,
      {
        ...configuracion,
        headers,
      }
    )

    verificarContexto()
    if (respuesta.status === 401) {
      const vigente = obtenerSesion()

      if (
        vigente?.accessToken ===
        sesionRenovada.accessToken
      ) {
        redirigirLogin()
      }

      throw new ApiError(
        'Tu sesión ha expirado.',
        401
      )
    }
  }

  const datos = await medirOperacion(
    `JSON ${rutaSegura(ruta)}`,
    () => respuesta.json().catch(() => null)
  )

  verificarContexto()
  if (!respuesta.ok) {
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