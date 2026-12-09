import { apiPost, apiFormulario, apiGet } from './api'
import { consultar, modificar, opcionesConsulta } from './consultasApi'

export interface DatosClienteNuevo {
  dni: string
  nombres: string
  apellidos: string
  correo: string
  telefono: string
  fechaNacimiento: string
}

export interface UsuarioCliente {
  id_usuario: number
  dni: string
  nombres: string
  apellidos: string
  correo: string
  telefono: string | null
  activo: boolean
}

export interface Cliente {
  id_cliente: number
  fecha_nacimiento?: string | null
  usuario: UsuarioCliente
}

export interface Consulta {
  id_consulta: number
  id_compra: number
  precio: number
  estado_pago: 'PAGADA' | 'PENDIENTE'
  estado_consulta:
    | 'DISPONIBLE'
    | 'AGENDADA'
    | 'UTILIZADA'
    | 'VENCIDA'
  fecha_vencimiento: string
  fecha_compra: string
  canal: string
  reprogramaciones_restantes: number
}

export interface Cita {
  id_cita: number
  id_consulta: number
  id_doctor: number
  id_sede: number
  fecha_inicio: string
  fecha_fin: string
  estado: string
  doctor?: { especialidad?: { nombre: string } }
}

export interface ResultadoCliente {
  cliente: Cliente
  consultas: Consulta[]
  citas: Cita[]
}

export interface Sede {
  id_sede: number
  nombre: string
  direccion: string | null
}

export interface Especialidad {
  id_especialidad: number
  nombre: string
  duracion_minutos: number
}

export interface HorarioDisponible {
  hora: string
  fechaInicio: string
  fechaFin: string
}

export interface DoctorDisponible {
  idDoctor: number
  nombreDoctor: string
  especialidad: string
  horarios: HorarioDisponible[]
}

export interface ResultadoCompra {
  exito: boolean
  id_compra: number
  id_consulta: number
  estado_pago: string
}

export interface ResultadoOperacion {
  exito: boolean
  mensaje?: string
  id_cita?: number
  id_consulta?: number
  estado_pago?: string
}

export const opcionesClientePromotor = (dni: string) =>
  opcionesConsulta<ResultadoCliente>(`/api/promotor/clientes/${dni}`, 15_000)

export const promotorService = {
  buscarCliente(dni: string) {
    if (!/^\d{8}$/.test(dni.trim())) {
      throw new Error('Ingresa un DNI válido.')
    }

    return consultar<ResultadoCliente>(
      `/api/promotor/clientes/${dni.trim()}`, 15_000
    )
  },

  crearCliente(datos: DatosClienteNuevo) {
    return modificar(() => apiPost<{ id_cliente: number }>('/api/promotor/clientes', datos),
      [`/api/promotor/clientes/${datos.dni}`])
  },

  obtenerVoucher(idConsulta: number) {
    return apiGet<{ voucherUrl: string; numero_operacion: string }>(
      `/api/pagos/${idConsulta}/voucher`,
    )
  },

  registrarCompra(
    idCliente: number,
    precio: number
  ) {
    return modificar(() => apiPost<ResultadoCompra>(
      '/api/promotor/compras',
      { idCliente, precio }
    ), ['/api/promotor/clientes'])
  },

  confirmarPago(
    idConsulta: number,
    numeroOperacion: string,
    voucher: File
  ) {
    const formulario = new FormData()

    formulario.append(
      'numeroOperacion',
      numeroOperacion.trim()
    )

    formulario.append('voucher', voucher)

    return modificar(() => apiFormulario<ResultadoOperacion>(
      `/api/pagos/bcp/${idConsulta}`,
      formulario
    ), ['/api/promotor/clientes'])
  },

  listarSedes() {
    return consultar<Sede[]>(
      '/api/promotor/sedes', 300_000
    )
  },

  listarEspecialidades(idSede: number) {
    return consultar<Especialidad[]>(
      `/api/promotor/especialidades?idSede=${idSede}`, 300_000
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

    return consultar<DoctorDisponible[]>(
      `/api/promotor/disponibilidad?${parametros}`, 0
    )
  },

  agendar(
    idConsulta: number,
    idDoctor: number,
    fechaInicio: string
  ) {
    return modificar(() => apiPost<ResultadoOperacion>(
      '/api/promotor/citas',
      {
        idConsulta,
        idDoctor,
        fechaInicio,
      }
    ), ['/api/promotor/clientes', '/api/promotor/disponibilidad'])
  },

  reprogramar(
    idCita: number,
    fechaNueva: string,
    motivo: string
  ) {
    return modificar(() => apiPost<ResultadoOperacion>(
      `/api/promotor/citas/${idCita}/reprogramar`,
      {
        fechaNueva,
        causa: 'CLIENTE',
        motivo,
      }
    ), ['/api/promotor/clientes', '/api/promotor/disponibilidad'])
  },

  cancelar(idCita: number, motivo: string) {
    return modificar(() => apiPost<ResultadoOperacion>(
      `/api/promotor/citas/${idCita}/cancelar`,
      {
        causa: 'CLIENTE',
        motivo,
      }
    ), ['/api/promotor/clientes', '/api/promotor/disponibilidad'])
  },
}