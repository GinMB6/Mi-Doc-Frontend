import { apiGet, apiPost } from './api'

import type {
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

export const recepcionService = {

  buscarCliente(dni: string) {
    const documento = dni.trim()

    if (!/^\d{8}$/.test(documento)) {
      throw new Error(
        'Ingresa un DNI válido de ocho dígitos.'
      )
    }

    return apiGet<ResultadoClienteRecepcion>(
      `${BASE}/clientes/${documento}`
    )
  },

  registrarCompra(
    idCliente: number,
    precio: number
  ) {
    if (![30, 38, 65].includes(precio)) {
      throw new Error('Importe no permitido.')
    }

    return apiPost<ResultadoCompra>(
      `${BASE}/compras`,
      {
        idCliente,
        precio,
      }
    )
  },

  confirmarPago(idConsulta: number) {
    return apiPost<ResultadoOperacion>(
      `${BASE}/consultas/${idConsulta}/confirmar-pago`,
      {}
    )
  },

  listarSedes() {
    return apiGet<Sede[]>(
      `${BASE}/sedes`
    )
  },

  listarEspecialidades(idSede: number) {
    return apiGet<Especialidad[]>(
      `${BASE}/especialidades?idSede=${idSede}`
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
      `${BASE}/disponibilidad?${parametros}`
    )
  },

  listarCitas(
    fecha: string,
    idSede?: number
  ) {
    const parametros = new URLSearchParams({
      fecha,
    })

    if (idSede && idSede > 0) {
      parametros.set(
        'idSede',
        String(idSede)
      )
    }

    return apiGet<CitaRecepcion[]>(
      `${BASE}/citas?${parametros}`
    )
  },

  agendar(
    idConsulta: number,
    idDoctor: number,
    fechaInicio: string
  ) {
    return apiPost<ResultadoOperacion>(
      `${BASE}/citas`,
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
    causa: CausaCambio,
    motivo: string
  ) {
    return apiPost<ResultadoOperacion>(
      `${BASE}/citas/${idCita}/reprogramar`,
      {
        fechaNueva,
        causa,
        motivo: motivo.trim(),
      }
    )
  },

  cancelar(
    idCita: number,
    causa: CausaCambio,
    motivo: string
  ) {
    return apiPost<ResultadoOperacion>(
      `${BASE}/citas/${idCita}/cancelar`,
      {
        causa,
        motivo: motivo.trim(),
      }
    )
  },
}