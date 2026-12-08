import { apiGet, apiPost, obtenerSesion } from './api'
import { queryClient } from './queryClient'

function clave() {
  const sesion = obtenerSesion()
  if (!sesion) throw new Error('Sesión no disponible.')
  return ['recepcion', sesion.usuario.idUsuario, sessionStorage.getItem('midoc_perfil_activo')] as const
}

function consultar<T>(ruta: string, vigencia: number): Promise<T> {
  return queryClient.fetchQuery({
    queryKey: [...clave(), ruta],
    queryFn: ({ signal }) => apiGet<T>(ruta, signal),
    staleTime: vigencia,
  })
}

async function modificar<T>(operacion: () => Promise<T>): Promise<T> {
  const contexto = clave()
  await queryClient.cancelQueries({ queryKey: contexto })
  try {
    return await operacion()
  } finally {
    await queryClient.cancelQueries({ queryKey: contexto })
    await queryClient.invalidateQueries({ queryKey: contexto, refetchType: 'none' })
  }
}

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

    return consultar<ResultadoClienteRecepcion>(`${BASE}/clientes/${documento}`, 10_000)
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
    ))
  },

  confirmarPago(idConsulta: number) {
    return modificar(() => apiPost<ResultadoOperacion>(
      `${BASE}/consultas/${idConsulta}/confirmar-pago`,
      {}
    ))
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

    return consultar<CitaRecepcion[]>(`${BASE}/citas?${parametros}`, 10_000)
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
    ))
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
    ))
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
    ))
  },
}