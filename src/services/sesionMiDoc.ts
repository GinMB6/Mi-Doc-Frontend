export type Rol = 'ADMINISTRADOR' | 'DOCTOR' | 'RECEPCION' | 'PROMOTOR_BCP' | 'CLIENTE'

export const nombresPerfiles = {
  ADMINISTRADOR: 'Administrador',
  DOCTOR: 'Doctor',
  RECEPCION: 'Recepción',
  PROMOTOR_BCP: 'Promotor BCP',
  CLIENTE: 'Cliente',
} as const satisfies Record<Rol, string>

export type Perfil = (typeof nombresPerfiles)[Rol]

export interface SesionMiDoc {
  accessToken: string
  venceEn?: number | null
  usuario: {
    idUsuario: number
    dni: string
    nombres: string
    apellidos: string
    rol: Rol
    perfiles: Rol[]
  }
}

const claveSesion = 'midoc_auth'
const clavePerfil = 'midoc_perfil_activo'

export function guardarSesionMiDoc({ accessToken, venceEn, usuario }: SesionMiDoc) {
  sessionStorage.setItem(claveSesion, JSON.stringify({ accessToken, venceEn, usuario }))
}

export function limpiarSesionMiDoc() {
  sessionStorage.removeItem(claveSesion)
  sessionStorage.removeItem(clavePerfil)
}

export function elegirPerfilMiDoc(perfil: Perfil) {
  sessionStorage.setItem(clavePerfil, perfil)
}

export function obtenerPerfilMiDoc() {
  return sessionStorage.getItem(clavePerfil)
}

export function obtenerSesionMiDoc(): SesionMiDoc | null {
  try {
    const guardado = sessionStorage.getItem(claveSesion)
    if (!guardado) return null

    const sesion = JSON.parse(guardado) as SesionMiDoc
    if (
      !sesion.accessToken ||
      !Array.isArray(sesion.usuario?.perfiles) ||
      (typeof sesion.venceEn === 'number' && sesion.venceEn * 1000 <= Date.now())
    ) {
      return null
    }
    return sesion
  } catch {
    return null
  }
}
