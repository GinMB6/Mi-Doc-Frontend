import { apiPost } from './api'
import { consultar, modificar, opcionesConsulta } from './consultasApi'

export type EstadoCitaDoctor =
  | 'AGENDADA'
  | 'ATENDIDA'
  | 'CANCELADA'
  | 'NO_ASISTIO'

export type ResultadoAtencion =
  | 'ATENDIDA'
  | 'NO_ASISTIO'

export interface CitaDoctor {
  id_cita: string
  id_doctor: string
  paciente: string
  especialidad: string
  sede: string
  fecha: string
  hora: string
  duracion_minutos: number
  estado: EstadoCitaDoctor
}

export interface RespuestaCitasDoctor {
  id_doctor: string
  filtros: {
    fecha: string | null
    estado: EstadoCitaDoctor | null
  }
  total: number
  citas: CitaDoctor[]
}

export interface RespuestaAgendaDoctor
  extends RespuestaCitasDoctor {
  fecha: string
}

export interface RespuestaResultadoDoctor {
  exito: boolean
  id_cita: string
  estado: ResultadoAtencion
  persistido: boolean
}

const BASE = '/api/doctores'

function generarFiltros(
  fecha?: string,
  estado?: EstadoCitaDoctor
) {
  const params = new URLSearchParams()

  if (fecha) params.set('fecha', fecha)
  if (estado) params.set('estado', estado)

  const query = params.toString()

  return query ? `?${query}` : ''
}

export const opcionesAgendaDoctor = (fecha?: string, estado?: EstadoCitaDoctor) =>
  opcionesConsulta<RespuestaAgendaDoctor>(`${BASE}/agenda${generarFiltros(fecha, estado)}`, 10_000)

export const opcionesCitasDoctor = (fecha?: string, estado?: EstadoCitaDoctor) =>
  opcionesConsulta<RespuestaCitasDoctor>(`${BASE}/citas${generarFiltros(fecha, estado)}`, 10_000)

export const doctorService = {
  consultarAgenda(
    fecha?: string,
    estado?: EstadoCitaDoctor
  ) {
    return consultar<RespuestaAgendaDoctor>(`${BASE}/agenda${generarFiltros(fecha, estado)}`, 10_000)
  },

  consultarCitas(
    fecha?: string,
    estado?: EstadoCitaDoctor
  ) {
    return consultar<RespuestaCitasDoctor>(`${BASE}/citas${generarFiltros(fecha, estado)}`, 10_000)
  },

  async registrarResultado(
    idCita: string,
    estado: ResultadoAtencion
  ) {
    if (!/^[1-9]\d*$/.test(idCita)) {
      throw new Error('Identificador de cita inválido.')
    }

    const resultado = await modificar(() => apiPost<RespuestaResultadoDoctor>(
      `${BASE}/citas/${idCita}/resultado`,
      { estado }
    ), [`${BASE}/agenda`, `${BASE}/citas`])

    if (!resultado.exito || !resultado.persistido) {
      throw new Error('No se pudo confirmar el registro del resultado.')
    }

    return resultado
  },
}

export function obtenerInicioCita(cita: CitaDoctor) {
  return new Date(`${cita.fecha}T${cita.hora}-05:00`)
}

export function puedeRegistrarResultado(cita: CitaDoctor, instante = Date.now()) {
  return (
    cita.estado === 'AGENDADA' &&
    obtenerInicioCita(cita).getTime() <= instante
  )
}

export function formatearHoraDoctor(hora: string) {
  const fecha = new Date(`2000-01-01T${hora}-05:00`)

  return new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(fecha)
}

export const ESTADOS_DOCTOR: Record<EstadoCitaDoctor, string> = {
  AGENDADA: 'Agendada',
  ATENDIDA: 'Atendida',
  CANCELADA: 'Cancelada',
  NO_ASISTIO: 'No asistió',
}