import { apiGet } from './api'
import type { Rol } from './api'

export interface PersonaOperacion {
  dni: string
  nombres: string
  apellidos: string
}

export interface ResponsableOperacion extends PersonaOperacion {
  id_usuario: number
  rol: {
    nombre: Rol
  }
}

export interface OperacionPago {
  id_consulta: number
  id_compra: number
  precio: number
  estado_pago: 'PAGADA'
  estado_consulta: string
  fecha_pago: string | null
  fecha_compra: string | null
  canal: string | null
  lugar_compra: string | null
  medio_pago: string | null
  numero_operacion: string | null
  tiene_voucher: boolean
  cliente: PersonaOperacion | null
  registrado_por: ResponsableOperacion | null
  confirmado_por: ResponsableOperacion | null
}

interface EvidenciaPago {
  voucherUrl: string
}

export const historialService = {
  listarPagos() {
    return apiGet<OperacionPago[]>(
      '/api/admin/historial/pagos'
    )
  },

  obtenerVoucher(idConsulta: number) {
    return apiGet<EvidenciaPago>(
      `/api/pagos/${idConsulta}/voucher`
    )
  },
}

export function nombrePersona(
  persona: PersonaOperacion | null
): string {
  return persona
    ? `${persona.nombres} ${persona.apellidos}`
    : 'No registrado'
}

export function importeSoles(valor: number): string {
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN',
    minimumFractionDigits: 2,
  }).format(Number(valor))
}

export const MEDIOS_PAGO: Record<string, string> = {
  POS_BCP: 'POS BCP',
  POS_CLINICA: 'POS Clínica',
  PAGO_WEB: 'Pago web',
  EFECTIVO: 'Efectivo',
}

export function fechaPagoLima(fecha: string | null): string {
  if (!fecha) return ''

  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(fecha))

  const obtener = (tipo: string) =>
    partes.find(p => p.type === tipo)?.value || ''

  return `${obtener('year')}-${obtener('month')}-${obtener('day')}`
}