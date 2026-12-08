import { obtenerSesion } from './api'
import { limpiarQueryCache } from './queryClient'

// ==========================================
// INTERFACES
// ==========================================

interface EntradaCache {
  datos: unknown
  vence: number
}

// ==========================================
// CONFIGURACIÓN
// ==========================================

const VIGENCIA = 30_000
const MAX_ENTRADAS = 100

const cache = new Map<string, EntradaCache>()

const pendientes = new Map<
  string,
  Promise<unknown>
>()

let identidadActual: string | null = null
let version = 0

// ==========================================
// INVALIDACIÓN DE CACHÉ
// ==========================================

export function limpiarCache(): void {
  version++

  cache.clear()
  pendientes.clear()

  limpiarQueryCache()
}

// ==========================================
// AISLAMIENTO POR SESIÓN Y PERFIL
// ==========================================

function sincronizarIdentidad(): string | null {

  const sesion = obtenerSesion()

  const perfil = sessionStorage.getItem(
    'midoc_perfil_activo'
  )

  const identidad = sesion
    ? JSON.stringify([
        sesion.usuario.idUsuario,
        sesion.usuario.rol,
        sesion.accessToken,
        perfil,
      ])
    : null

  if (identidad !== identidadActual) {

    limpiarCache()

    identidadActual = identidad
  }

  return identidad
}

// ==========================================
// VALIDACIÓN DE PETICIONES PENDIENTES
// ==========================================

function validarContexto(
  identidad: string,
  versionInicial: number
): void {

  const identidadVigente =
    sincronizarIdentidad()

  if (
    identidadVigente !== identidad ||
    versionInicial !== version
  ) {
    throw new Error(
      'La solicitud fue invalidada. ' +
      'Vuelve a consultar la información.'
    )
  }
}

// ==========================================
// CONTROL DE MEMORIA
// ==========================================

function eliminarEntradasVencidas(): void {

  const ahora = Date.now()

  for (const [clave, entrada] of cache) {

    if (entrada.vence <= ahora) {
      cache.delete(clave)
    }
  }
}

function limitarCache(): void {

  while (cache.size >= MAX_ENTRADAS) {

    const primeraClave =
      cache.keys().next().value

    if (primeraClave === undefined) {
      break
    }

    cache.delete(primeraClave)
  }
}

// ==========================================
// CONSULTAS CON CACHÉ
// ==========================================

export async function obtenerConCache<T>(
  clave: string,
  solicitar: () => Promise<T>,
  vigencia = VIGENCIA
): Promise<T> {

  const identidad = sincronizarIdentidad()

  if (!identidad) {
    throw new Error(
      'Debes iniciar sesión nuevamente.'
    )
  }

  eliminarEntradasVencidas()

  const versionInicial = version

  const entrada = cache.get(clave)

  // Reutilizar información vigente.

  if (entrada && entrada.vence > Date.now()) {

    validarContexto(
      identidad,
      versionInicial
    )

    return structuredClone(entrada.datos) as T
  }

  // Compartir peticiones simultáneas.

  const pendiente = pendientes.get(clave)

  if (pendiente) {

    const datos = await pendiente

    validarContexto(
      identidad,
      versionInicial
    )

    return structuredClone(datos) as T
  }

  // Crear una nueva petición.

  const solicitud = Promise.resolve()
    .then(() => {

      validarContexto(
        identidad,
        versionInicial
      )

      return solicitar()
    })
    .then(datos => {

      validarContexto(
        identidad,
        versionInicial
      )

      if (
        Number.isFinite(vigencia) &&
        vigencia > 0
      ) {

        eliminarEntradasVencidas()
        limitarCache()

        cache.set(clave, {
          datos: structuredClone(datos),
          vence: Date.now() + vigencia,
        })
      }

      return datos
    })

  pendientes.set(clave, solicitud)

  try {

    const datos = await solicitud

    validarContexto(
      identidad,
      versionInicial
    )

    return structuredClone(datos) as T

  } finally {

    // Una petición antigua no puede eliminar
    // una petición nueva con la misma clave.

    if (pendientes.get(clave) === solicitud) {
      pendientes.delete(clave)
    }
  }
}

// ==========================================
// OPERACIONES QUE MODIFICAN INFORMACIÓN
// ==========================================

export async function ejecutarSinCache<T>(
  solicitar: () => Promise<T>
): Promise<T> {

  const identidad = sincronizarIdentidad()

  if (!identidad) {
    throw new Error(
      'Debes iniciar sesión nuevamente.'
    )
  }

  limpiarCache()

  try {

    const datos = await solicitar()

    if (sincronizarIdentidad() !== identidad) {
      throw new Error(
        'La sesión o el perfil ha cambiado.'
      )
    }

    return datos

  } finally {

    limpiarCache()
  }
}