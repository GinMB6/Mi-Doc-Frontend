export interface ValidarDniRequest {
  dni: string
}

export interface ValidarDniResponse {
  mensaje: string
}

export interface DatosClienteRegistro {
  dni: string
  nombres: string
  apellidos: string
  telefono: string
  correo: string
  fechaNacimiento: string
}

export interface ConfiguracionRegistro {
  requiereConfirmacion: boolean
}

export interface IniciarRegistroRequest {
  datosCliente: DatosClienteRegistro
  contrasena: string
  confirmacionContrasena: string
}

export interface IniciarRegistroResponse {
  creado?: boolean
  mensaje: string
}

type ConfirmacionRegistro =
  | { accessToken: string }
  | { tokenConfirmacion: string }
  | { contrasena: string }

export type CrearCuentaRequest = ConfirmacionRegistro & {
  datosCliente: DatosClienteRegistro
}

export interface CrearCuentaResponse {
  creado: boolean
  mensaje: string
}
