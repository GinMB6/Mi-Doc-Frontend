import { invalidarContextoPerfil, obtenerSesion } from './api'
import type { Rol } from './api'

import { limpiarCache } from './cacheService'

// ==========================================
// NOMBRES DE PERFILES
// ==========================================

export const nombresPerfiles: Record<Rol, string> = {
  ADMINISTRADOR: 'Administrador',
  DOCTOR: 'Doctor',
  RECEPCION: 'Recepción',
  PROMOTOR_BCP: 'Promotor BCP',
  CLIENTE: 'Cliente',
}

// ==========================================
// RUTAS POR PERFIL
// ==========================================

export const rutasPorPerfil: Record<Rol, string> = {
  ADMINISTRADOR: '/administrador/inicio',
  DOCTOR: '/doctor/inicio',
  RECEPCION: '/recepcion/inicio',
  PROMOTOR_BCP: '/promotor/inicio',
  CLIENTE: '/cliente/inicio',
}

// ==========================================
// PERFILES DISPONIBLES
// ==========================================

export function obtenerPerfilesDisponibles(): Rol[] {
  const sesion = obtenerSesion()

  return sesion
    ? [...new Set(sesion.usuario.perfiles)]
    : []
}

// ==========================================
// PERFIL ACTIVO
// ==========================================

export function obtenerPerfilActivo(): Rol | null {
  const sesion = obtenerSesion()

  if (!sesion) return null

  const guardado = sessionStorage.getItem(
    'midoc_perfil_activo'
  )

  if (!guardado) return null

  const perfil = sesion.usuario.perfiles.find(
    rol =>
      rol === guardado ||
      nombresPerfiles[rol] === guardado
  )

  if (!perfil) {

    sessionStorage.removeItem(
      'midoc_perfil_activo'
    )

    limpiarCache()

    return null
  }

  // Normalizar perfiles almacenados anteriormente.

  if (guardado !== perfil) {

    sessionStorage.setItem(
      'midoc_perfil_activo',
      perfil
    )

    limpiarCache()
  }

  return perfil
}

// ==========================================
// SELECCIÓN Y CAMBIO DE PERFIL
// ==========================================

export function seleccionarPerfil(
  perfil: Rol
): string {

  const sesion = obtenerSesion()

  if (!sesion) {

    limpiarCache()

    throw new Error(
      'Debes iniciar sesión nuevamente.'
    )
  }

  if (!sesion.usuario.perfiles.includes(perfil)) {
    throw new Error(
      'No tienes permisos para acceder a este perfil.'
    )
  }

  const perfilAnterior = obtenerPerfilActivo()

  sessionStorage.setItem(
    'midoc_perfil_activo',
    perfil
  )

  // Invalidar la información del perfil anterior.

  if (perfilAnterior !== perfil) {
    invalidarContextoPerfil()
    limpiarCache()
  }

  return rutasPorPerfil[perfil]
}