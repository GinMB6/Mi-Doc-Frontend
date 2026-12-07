import { apiGet, apiPost } from './api'

import type {
  Consulta,
  Sede,
  Especialidad,
  DoctorDisponible,
  ResultadoOperacion,
} from './promotorService'

export interface PerfilCliente {
  usuario: {
    idUsuario: number
    dni: string
    nombres: string
    apellidos: string
    correo: string
    telefono: string | null
  }

  cliente: {
    id_cliente: number
    id_usuario: number
    fecha_nacimiento: string | null
  }
}

export interface CitaCliente {
  id_cita: number
  id_consulta: number
  id_doctor: number
  id_sede: number
  fecha_inicio: string
  fecha_fin: string
  duracion_minutos: number
  estado: string
  motivo_cancelacion?: string | null

  sede?: {
    nombre: string
    direccion?: string | null
  }

  doctor?: {
    usuario?: {
      nombres: string
      apellidos: string
    }

    especialidad?: {
      nombre: string
    }
  }

  consulta?: {
    precio: number
    estado_pago: string
    fecha_vencimiento: string
  }
}

export const clienteService = {
  obtenerPerfil() {
    return apiGet<PerfilCliente>(
      '/api/cliente/perfil'
    )
  },

  listarConsultas() {
    return apiGet<Consulta[]>(
      '/api/cliente/consultas'
    )
  },

  listarCitas() {
    return apiGet<CitaCliente[]>(
      '/api/cliente/citas'
    )
  },

  listarSedes() {
    return apiGet<Sede[]>(
      '/api/cliente/sedes'
    )
  },

  listarEspecialidades(idSede: number) {
    return apiGet<Especialidad[]>(
      `/api/cliente/especialidades?idSede=${idSede}`
    )
  },

  obtenerDisponibilidad(
    idSede: number,
    idEspecialidad: number,
    fecha: string
  ) {
    const parametros = new URLSearchParams({
      idSede: String(idSede),
      idEspecialidad: String(idEspecialidad),
      fecha,
    })

    return apiGet<DoctorDisponible[]>(
      `/api/cliente/disponibilidad?${parametros}`
    )
  },

  agendar(
    idConsulta: number,
    idDoctor: number,
    fechaInicio: string
  ) {
    return apiPost<ResultadoOperacion>(
      '/api/cliente/citas',
      {
        idConsulta,
        idDoctor,
        fechaInicio,
      }
    )
  },

  reprogramar(
    idCita: number,
    fechaNueva: string,
    motivo: string
  ) {
    return apiPost<ResultadoOperacion>(
      `/api/cliente/citas/${idCita}/reprogramar`,
      {
        fechaNueva,
        motivo,
      }
    )
  },

  cancelar(
    idCita: number,
    motivo: string
  ) {
    return apiPost<ResultadoOperacion>(
      `/api/cliente/citas/${idCita}/cancelar`,
      { motivo }
    )
  },
}

export function formatearFecha(fecha: string) {
  if (!fecha) return 'No registrada'

  return new Date(
    fecha.length === 10
      ? `${fecha}T12:00:00-05:00`
      : fecha
  ).toLocaleDateString('es-PE', {
    timeZone: 'America/Lima',
  })
}

export function formatearHora(fecha: string) {
  if (!fecha) return 'No registrada'

  return new Date(fecha).toLocaleTimeString(
    'es-PE',
    {
      timeZone: 'America/Lima',
      hour: '2-digit',
      minute: '2-digit',
    }
  )
}

export function fechaActualLima() {
  const partes = new Intl.DateTimeFormat(
    'en-CA',
    {
      timeZone: 'America/Lima',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }
  ).formatToParts(new Date())

  const obtener = (tipo: string) =>
    partes.find((p) => p.type === tipo)?.value

  return `${obtener('year')}-${obtener('month')}-${obtener('day')}`
}