import { apiPost } from './api'
import { consultar, modificar, opcionesConsulta } from './consultasApi'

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

export const opcionesObtenerPerfil = () => opcionesConsulta<PerfilCliente>('/api/cliente/perfil', 10_000)

export const opcionesListarConsultas = () => opcionesConsulta<Consulta[]>('/api/cliente/consultas', 10_000)

export const opcionesListarCitas = () => opcionesConsulta<CitaCliente[]>('/api/cliente/citas', 10_000)

export const clienteService = {
  obtenerPerfil() {
    return consultar<PerfilCliente>('/api/cliente/perfil', 10_000)
  },

  listarConsultas() {
    return consultar<Consulta[]>('/api/cliente/consultas', 10_000)
  },

  listarCitas() {
    return consultar<CitaCliente[]>('/api/cliente/citas', 10_000)
  },

  listarSedes() {
    return consultar<Sede[]>('/api/cliente/sedes', 300_000)
  },

  listarEspecialidades(idSede: number) {
    return consultar<Especialidad[]>(`/api/cliente/especialidades?idSede=${idSede}`, 300_000)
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

    return consultar<DoctorDisponible[]>(
      `/api/cliente/disponibilidad?${parametros}`, 0
    )
  },

  agendar(
    idConsulta: number,
    idDoctor: number,
    fechaInicio: string
  ) {
    return modificar(() => apiPost<ResultadoOperacion>(
      '/api/cliente/citas',
      {
        idConsulta,
        idDoctor,
        fechaInicio,
      }
    ), ['/api/cliente/citas', '/api/cliente/consultas', '/api/cliente/disponibilidad'])
  },

  tarifaWeb(idSede: number, idEspecialidad: number) {
    return opcionesConsulta<{ precio: number }>(
      `/api/cliente/tarifa-web?idSede=${idSede}&idEspecialidad=${idEspecialidad}`, 30_000,
    )
  },

  agendarWeb(datos: {
    solicitud: string
    idSede: number
    idEspecialidad: number
    idDoctor: number
    fechaInicio: string
    precio: number
  }) {
    return modificar(() => apiPost<ResultadoOperacion>('/api/cliente/citas/web', datos),
      ['/api/cliente/citas', '/api/cliente/consultas', '/api/cliente/disponibilidad'])
  },

  reprogramar(
    idCita: number,
    fechaNueva: string,
    motivo: string
  ) {
    return modificar(() => apiPost<ResultadoOperacion>(
      `/api/cliente/citas/${idCita}/reprogramar`,
      {
        fechaNueva,
        motivo,
      }
    ), ['/api/cliente/citas', '/api/cliente/consultas', '/api/cliente/disponibilidad'])
  },

  cancelar(
    idCita: number,
    motivo: string
  ) {
    return modificar(() => apiPost<ResultadoOperacion>(
      `/api/cliente/citas/${idCita}/cancelar`,
      { motivo }
    ), ['/api/cliente/citas', '/api/cliente/consultas', '/api/cliente/disponibilidad'])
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