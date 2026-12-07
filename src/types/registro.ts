export type EstadoRegistro =
  | 'CUENTA_ACTIVA'
  | 'CLIENTE_PREEXISTENTE'
  | 'CLIENTE_NUEVO'

// ==========================================
// VALIDACIÓN DEL DNI
// ==========================================

export interface ValidarDniRequest {
  dni: string
}

export interface ValidarDniResponse {
  mensaje: string
}

// ==========================================
// DATOS PERSONALES
// ==========================================

export interface DatosClienteRegistro {
  dni: string
  nombres: string
  apellidos: string
  telefono: string
  correo: string
  fechaNacimiento: string
}

// ==========================================
// CONFIRMACIÓN DE CORREO
// ==========================================

export interface EnviarCodigoRequest {
  correo: string
  contrasena: string
}

export interface EnviarCodigoResponse {
  mensaje: string
}

// ==========================================
// COMPATIBILIDAD CON VERIFICACIÓN ANTERIOR
// ==========================================

export interface VerificarCodigoRequest {
  correo: string
  codigo: string
}

export interface VerificarCodigoResponse {
  verificado: boolean
  mensaje: string
  accessToken: string
}

// ==========================================
// CREACIÓN DEFINITIVA DE CUENTA
// ==========================================

export interface CrearCuentaRequest {
  accessToken: string
  datosCliente: DatosClienteRegistro
}

export interface CrearCuentaResponse {
  creado: boolean
  mensaje: string
}

// ==========================================
// REGISTRO PENDIENTE
// ==========================================

export interface RegistroPendiente {
  datos: DatosClienteRegistro
  vence: number
}