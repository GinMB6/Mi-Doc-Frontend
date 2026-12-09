import { apiPost } from './api'
import { consultar, modificar, opcionesConsulta } from './consultasApi'

import type {
  DatosClienteNuevo,
  ResultadoCliente,
  ResultadoCompra,
  ResultadoOperacion,
  Sede,
  Especialidad,
  DoctorDisponible,
} from './promotorService'

import type {
  CitaCliente,
} from './clienteService'

export type CausaCambio =
  | 'CLIENTE'
  | 'CLINICA'
  | 'PERSONAL'

export interface CitaRecepcion extends CitaCliente {
  consulta?: {
    precio: number
    estado_pago: string
    fecha_vencimiento: string

    compra?: {
      cliente?: {
        usuario?: {
          dni: string
          nombres: string
          apellidos: string
        }
      }
    }
  }
}

export interface ResultadoClienteRecepcion
  extends Omit<ResultadoCliente, 'citas'> {
  citas: CitaCliente[]
}

const BASE = '/api/recepcion'

function rutaAgenda(fecha: string, idSede?: number) {
  const parametros = new URLSearchParams({ fecha })
  if (idSede && idSede > 0) parametros.set('idSede', String(idSede))
  return `${BASE}/citas?${parametros}`
}

export const opcionesAgendaRecepcion = (fecha: string) =>
  opcionesConsulta<CitaRecepcion[]>(rutaAgenda(fecha), 10_000)

export const recepcionService = {

  buscarCliente(dni: string) {
    const documento = dni.trim()

    if (!/^\d{8}$/.test(documento)) {
      throw new Error(
        'Ingresa un DNI válido de ocho dígitos.'
      )
    }

    return consultar<ResultadoClienteRecepcion>(`${BASE}/clientes/${documento}`, 10_000)
  },

  crearCliente(datos: DatosClienteNuevo) {
    return modificar(() => apiPost<{ id_cliente: number }>(`${BASE}/clientes`, datos),
      [`${BASE}/clientes/${datos.dni}`])
  },

  registrarCompra(
    idCliente: number,
    precio: number
  ) {
    if (![30, 38, 65].includes(precio)) {
      throw new Error('Importe no permitido.')
    }

    return modificar(() => apiPost<ResultadoCompra>(
      `${BASE}/compras`,
      {
        idCliente,
        precio,
      }
    ), [`${BASE}/clientes`, `${BASE}/citas`, `${BASE}/disponibilidad`])
  },

  confirmarPago(idConsulta: number) {
    return modificar(() => apiPost<ResultadoOperacion>(
      `${BASE}/consultas/${idConsulta}/confirmar-pago`,
      {}
    ), [`${BASE}/clientes`, `${BASE}/citas`, `${BASE}/disponibilidad`])
  },

  listarSedes() {
    return consultar<Sede[]>(`${BASE}/sedes`, 300_000)
  },

  listarEspecialidades(idSede: number) {
    return consultar<Especialidad[]>(`${BASE}/especialidades?idSede=${idSede}`, 300_000)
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
      `${BASE}/disponibilidad?${parametros}`, 0
    )
  },

  listarCitas(
    fecha: string,
    idSede?: number
  ) {
    return consultar<CitaRecepcion[]>(rutaAgenda(fecha, idSede), 10_000)
  },

  agendar(
    idConsulta: number,
    idDoctor: number,
    fechaInicio: string
  ) {
    return modificar(() => apiPost<ResultadoOperacion>(
      `${BASE}/citas`,
      {
        idConsulta,
        idDoctor,
        fechaInicio,
      }
    ), [`${BASE}/clientes`, `${BASE}/citas`, `${BASE}/disponibilidad`])
  },

  reprogramar(
    idCita: number,
    fechaNueva: string,
    causa: CausaCambio,
    motivo: string
  ) {
    return modificar(() => apiPost<ResultadoOperacion>(
      `${BASE}/citas/${idCita}/reprogramar`,
      {
        fechaNueva,
        causa,
        motivo: motivo.trim(),
      }
    ), [`${BASE}/clientes`, `${BASE}/citas`, `${BASE}/disponibilidad`])
  },

  cancelar(
    idCita: number,
    causa: CausaCambio,
    motivo: string
  ) {
    return modificar(() => apiPost<ResultadoOperacion>(
      `${BASE}/citas/${idCita}/cancelar`,
      {
        causa,
        motivo: motivo.trim(),
      }
    ), [`${BASE}/clientes`, `${BASE}/citas`, `${BASE}/disponibilidad`])
  },
}