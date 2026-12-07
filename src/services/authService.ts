import {
  apiPost,
  guardarSesion,
  cerrarSesion,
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
    { dni: dni.trim() },
    false
  )
}

export function cerrarSesionMiDoc(): void {
  cerrarSesion()
  window.location.replace('/login')
}