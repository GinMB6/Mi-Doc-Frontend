import { api, apiGet, apiPost } from './api'

import { queryClient } from './queryClient'
import { obtenerSesion } from './api'

import type { Rol } from './api'
import type { CitaRecepcion } from './recepcionService'


// ==========================================
// INTERFACES
// ==========================================

export interface DashboardAdministrador {
  usuarios: number
  usuariosActivos: number
  clientes: number
  doctores: number
  doctoresActivos: number
  sedes: number
  especialidades: number
  consultas: number
  pagosPendientes: number
  pagosConfirmados: number
  citasAgendadas: number
  citasAtendidas: number
  citasCanceladas: number
  citasNoAsistidas: number
}

export interface UsuarioAdministrador {
  id_usuario: number
  id_rol: number
  dni: string
  nombres: string
  apellidos: string
  correo: string
  telefono: string | null
  activo: boolean
  cuenta_vinculada: boolean
  fecha_registro: string
  rol: { nombre: Rol }
}

export interface DoctorAdministrador {
  id_doctor: number
  id_usuario: number
  id_especialidad: number
  id_sede: number
  usuario: {
    nombres: string
    apellidos: string
    activo: boolean
  }
  especialidad: { nombre: string }
  sede: { nombre: string }
}

export interface HorarioAdministrador {
  id_horario: number
  id_doctor: number
  dia_semana: number
  hora_inicio: string
  hora_fin: string
  vigencia_desde: string
  vigencia_hasta: string
  activo: boolean
}

export interface EspecialidadAdministrador {
  id_especialidad: number
  nombre: string
  descripcion: string | null
  duracion_minutos: number
  activa: boolean
}

export interface SedeAdministrador {
  id_sede: number
  nombre: string
  direccion: string | null
  activa: boolean
}

export interface DatosPersonal {
  dni: string
  nombres: string
  apellidos: string
  correo: string
  telefono?: string | null
  rol: Exclude<Rol, 'CLIENTE'>
  idEspecialidad?: number
  idSede?: number
}

export type EdicionPersonal = Partial<Pick<
  DatosPersonal,
  'nombres' | 'apellidos' | 'correo' | 'telefono'
>>

export interface DatosHorario {
  idDoctor: number
  diaSemana: number
  horaInicio: string
  horaFin: string
  vigenciaDesde: string
  vigenciaHasta: string
  activo: boolean
}

export interface ResultadoAdministrativo {
  exito: boolean
  mensaje?: string
  id_usuario?: number
  id_doctor?: number | null
  id_horario?: number
}

export interface ResultadoInvitacion {
  exito?: boolean
  mensaje?: string
  id_usuario?: number
}

// ==========================================
// CONFIGURACIÓN
// ==========================================

const BASE = '/api/admin'

async function ejecutarCambio<T>(
  solicitar: () => Promise<T>,
  recursos: string[],
): Promise<T> {
  const id = obtenerSesion()?.usuario.idUsuario
  const perfil = sessionStorage.getItem('midoc_perfil_activo')
  if (!id) throw new Error('Debes iniciar sesión nuevamente.')
  try {
    return await solicitar()
  } finally {
    if (obtenerSesion()?.usuario.idUsuario === id &&
        sessionStorage.getItem('midoc_perfil_activo') === perfil) {
      void queryClient.invalidateQueries({
        predicate: ({ queryKey: k }) =>
          k[0] === 'midoc' && k[1] === id && k[2] === perfil &&
          k[3] === 'admin' && recursos.includes(String(k[4])),
      })
    }
  }
}

// ==========================================
// SERVICIO ADMINISTRATIVO
// ==========================================

export const administradorService = {

  // ========================================
  // DASHBOARD
  // ========================================

  obtenerDashboard() {
    return apiGet<DashboardAdministrador>(
        `${BASE}/dashboard`
      )
  },

  // ========================================
  // USUARIOS Y PERSONAL
  // ========================================

  listarUsuarios() {
    return apiGet<UsuarioAdministrador[]>(
        `${BASE}/usuarios`
      )
  },

  crearPersonal(datos: DatosPersonal) {
    return ejecutarCambio(
      () => apiPost<ResultadoAdministrativo>(
        `${BASE}/personal`,
        datos
      ),
      ['usuarios', 'doctores', 'dashboard']
    )
  },

  actualizarPersonal(
    idUsuario: number,
    datos: EdicionPersonal
  ) {
    return ejecutarCambio(
      () => api<ResultadoAdministrativo>(
        `${BASE}/personal/${idUsuario}`,
        {
          method: 'PUT',
          body: JSON.stringify(datos),
        }
      ),
      ['usuarios', 'doctores', 'historial-pagos']
    )
  },

  cambiarEstado(
    idUsuario: number,
    activo: boolean
  ) {
    return ejecutarCambio(
      () => api<ResultadoAdministrativo>(
        `${BASE}/personal/${idUsuario}/estado`,
        {
          method: 'PATCH',
          body: JSON.stringify({ activo }),
        }
      ),
      ['usuarios', 'doctores', 'dashboard']
    )
  },

  // ========================================
  // DOCTORES
  // ========================================

  listarDoctores() {
    return apiGet<DoctorAdministrador[]>(
        `${BASE}/doctores`
      )
  },

  // ========================================
  // HORARIOS MÉDICOS
  // ========================================

  listarHorarios() {
    return apiGet<HorarioAdministrador[]>(
        `${BASE}/horarios`
      )
  },

  crearHorario(datos: DatosHorario) {
    return ejecutarCambio(
      () => apiPost<ResultadoAdministrativo>(
        `${BASE}/horarios`,
        datos
      ),
      ['horarios']
    )
  },

  actualizarHorario(
    idHorario: number,
    datos: DatosHorario
  ) {
    return ejecutarCambio(
      () => api<ResultadoAdministrativo>(
        `${BASE}/horarios/${idHorario}`,
        {
          method: 'PUT',
          body: JSON.stringify(datos),
        }
      ),
      ['horarios']
    )
  },

  // ========================================
  // ESPECIALIDADES Y SEDES
  // ========================================

  listarEspecialidades() {
    return apiGet<EspecialidadAdministrador[]>(
        `${BASE}/especialidades`
      )
  },

  listarSedes() {
    return apiGet<SedeAdministrador[]>(
        `${BASE}/sedes`
      )
  },

  // ========================================
  // CITAS
  // ========================================

  listarCitas(
    fecha: string,
    idSede?: number
  ) {
    const params = new URLSearchParams({
      fecha,
    })

    if (idSede && idSede > 0) {
      params.set(
        'idSede',
        String(idSede)
      )
    }

    return apiGet<CitaRecepcion[]>(
      `${BASE}/citas?${params.toString()}`
    )
  },

  // ========================================
  // ACTIVACIÓN DE CUENTAS
  // ========================================

  invitarPersonal(
    idUsuario: number,
    correo: string
  ) {
    return ejecutarCambio(
      () => apiPost<ResultadoInvitacion>(
        `/api/cuentas/personal/${idUsuario}/invitar`,
        {
          correo: correo.trim().toLowerCase(),
        }
      ),
      ['usuarios']
    )
  },
}

// ==========================================
// CONSTANTES
// ==========================================

export const NOMBRES_ROLES: Record<Rol, string> = {
  ADMINISTRADOR: 'Administrador',
  PROMOTOR_BCP: 'Promotor BCP',
  RECEPCION: 'Recepción',
  DOCTOR: 'Doctor',
  CLIENTE: 'Cliente',
}

export const DIAS_SEMANA: Record<number, string> = {
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
  7: 'Domingo',
}