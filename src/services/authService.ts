import {
  API_URL,
  apiPost,
  guardarSesion,
  cerrarSesion,
  obtenerSesion,
  renovarSesion,
} from './api'

import type {
  SesionMiDoc,
  Rol,
} from './api'

interface RespuestaLogin extends SesionMiDoc {
  mensaje: string
}

const ROLES_VALIDOS: Rol[] = [
  'ADMINISTRADOR',
  'DOCTOR',
  'RECEPCION',
  'PROMOTOR_BCP',
  'CLIENTE',
]

let cerrandoSesion = false

export async function iniciarSesion(
  dni: string,
  password: string
): Promise<RespuestaLogin> {

  cerrarSesion()

  const datos = await apiPost<RespuestaLogin>(
    '/api/auth/login',
    {
      dni: dni.trim(),
      password,
    },
    false
  )

  if (
    !datos ||
    !datos.accessToken ||
    !datos.refreshToken ||
    !datos.usuario ||
    !ROLES_VALIDOS.includes(datos.usuario.rol) ||
    !Array.isArray(datos.usuario.perfiles) ||
    !datos.usuario.perfiles.includes(
      datos.usuario.rol
    )
  ) {
    throw new Error(
      'La respuesta de autenticación es inválida.'
    )
  }

  guardarSesion({
    accessToken: datos.accessToken,
    refreshToken: datos.refreshToken,
    usuario: datos.usuario,
  })

  return datos
}

export async function solicitarRecuperacion(
  dni: string
): Promise<{ mensaje: string }> {

  if (!/^\d{8}$/.test(dni.trim())) {
    throw new Error(
      'Ingresa un DNI válido de 8 dígitos.'
    )
  }

  return apiPost(
    '/api/cuentas/recuperar',
    {
      dni: dni.trim(),
    },
    false
  )
}

async function revocarToken(
  accessToken: string
): Promise<Response> {

  return fetch(
    `${API_URL}/api/auth/logout`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    }
  )
}

export async function cerrarSesionMiDoc():
  Promise<void> {

  if (cerrandoSesion) return

  cerrandoSesion = true

  try {

    const sesion = obtenerSesion()

    if (sesion) {

      let respuesta = await revocarToken(
        sesion.accessToken
      )

      if (respuesta.status === 401) {

        const renovada = await renovarSesion()

        respuesta = await revocarToken(
          renovada.accessToken
        )
      }

      if (!respuesta.ok) {
        console.warn(
          'No se pudo revocar la sesión remota.'
        )
      }
    }

  } catch {

    console.warn(
      'Se cerrará únicamente la sesión local.'
    )

  } finally {

    cerrarSesion()

    window.location.replace('/login')
  }
}