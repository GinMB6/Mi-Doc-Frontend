import { apiPost } from './api'

import type {
  CrearCuentaRequest,
  CrearCuentaResponse,
  EnviarCodigoRequest,
  EnviarCodigoResponse,
  ValidarDniRequest,
  ValidarDniResponse,
  VerificarCodigoRequest,
  VerificarCodigoResponse,
  DatosClienteRegistro,
} from '../types/registro'

import {
  validarNuevaContrasena,
} from './activacionService'

// ==========================================
// VALIDACIONES
// ==========================================

function normalizarDni(dni: string): string {
  const valor = dni.trim()

  if (!/^\d{8}$/.test(valor)) {
    throw new Error(
      'El DNI debe contener 8 dígitos.'
    )
  }

  return valor
}

function normalizarCorreo(correo: string): string {
  const valor = correo.trim().toLowerCase()

  if (
    valor.length > 254 ||
    !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(valor)
  ) {
    throw new Error(
      'Ingresa un correo electrónico válido.'
    )
  }

  const dominio = valor.split('@')[1]

  if (
    /\.(example|invalid|test|localhost)$/.test(dominio) ||
    [
      'example.com',
      'example.org',
      'example.net',
      'localhost',
    ].includes(dominio)
  ) {
    throw new Error(
      'Ingresa un correo electrónico real.'
    )
  }

  return valor
}

function normalizarTelefono(
  telefono: string
): string {
  const valor = telefono.trim()

  if (!/^(?:\+51)?9\d{8}$/.test(valor)) {
    throw new Error(
      'Ingresa un número celular peruano válido.'
    )
  }

  return valor.replace(/^\+51/, '')
}

function validarNombre(
  valor: string,
  campo: string
): string {
  const texto = valor.trim()

  if (
    !texto ||
    texto.length > 100 ||
    !/^[\p{L} '’-]+$/u.test(texto) ||
    !/\p{L}/u.test(texto)
  ) {
    throw new Error(
      `El campo ${campo} es inválido.`
    )
  }

  return texto
}

function validarFechaNacimiento(
  fecha: string
): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    throw new Error(
      'Ingresa una fecha de nacimiento válida.'
    )
  }

  const fechaConvertida = new Date(
    `${fecha}T00:00:00Z`
  )

  if (
    Number.isNaN(fechaConvertida.getTime()) ||
    fechaConvertida.toISOString().slice(0, 10) !== fecha
  ) {
    throw new Error(
      'La fecha de nacimiento es inválida.'
    )
  }

  const partes = new Intl.DateTimeFormat(
    'en-CA',
    {
      timeZone: 'America/Lima',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }
  ).formatToParts(new Date())

  const anio = partes.find(
    parte => parte.type === 'year'
  )?.value

  const mes = partes.find(
    parte => parte.type === 'month'
  )?.value

  const dia = partes.find(
    parte => parte.type === 'day'
  )?.value

  const hoy = `${anio}-${mes}-${dia}`

  if (fecha > hoy || fecha.startsWith('0000-')) {
    throw new Error(
      'La fecha de nacimiento es inválida.'
    )
  }

  return fecha
}

// ==========================================
// NORMALIZAR DATOS DEL CLIENTE
// ==========================================

export function validarDatosCliente(
  datos: DatosClienteRegistro
): DatosClienteRegistro {
  const { datosNormalizados, errores } = evaluarDatosCliente(datos)
  const primerError = Object.values(errores)[0]
  if (primerError) throw new Error(primerError)
  return datosNormalizados
}

export function evaluarDatosCliente(datos: DatosClienteRegistro) {
  type Campo = keyof DatosClienteRegistro
  const validadores: Record<Campo, (valor: string) => string> = {
    dni: normalizarDni,
    nombres: valor => validarNombre(valor, 'nombres'),
    apellidos: valor => validarNombre(valor, 'apellidos'),
    telefono: normalizarTelefono,
    correo: normalizarCorreo,
    fechaNacimiento: validarFechaNacimiento,
  }

  const datosNormalizados = { ...datos }
  const errores: Partial<Record<Campo, string>> = {}

  for (const campo of Object.keys(validadores) as Campo[]) {
    try {
      datosNormalizados[campo] = validadores[campo](datos[campo])
    } catch (error) {
      errores[campo] = error instanceof Error ? error.message : 'Revisa este dato.'
    }
  }

  return { datosNormalizados, errores }
}

// ==========================================
// VALIDAR DNI
// ==========================================

export async function validarDniRegistro(
  datos: ValidarDniRequest
): Promise<ValidarDniResponse> {

  const dni = normalizarDni(datos.dni)

  return apiPost<ValidarDniResponse>(
    '/api/auth/registro/validar-dni',
    { dni },
    false
  )
}

// ==========================================
// ENVIAR CONFIRMACIÓN POR CORREO
// ==========================================

export async function enviarCodigoVerificacion(
  datos: EnviarCodigoRequest
): Promise<EnviarCodigoResponse> {

  const correo = normalizarCorreo(
    datos.correo
  )

  const errorContrasena =
    validarNuevaContrasena(
      datos.contrasena
    )

  if (errorContrasena) {
    throw new Error(errorContrasena)
  }

  const respuesta =
    await apiPost<EnviarCodigoResponse>(
      '/api/auth/registro/enviar-codigo',
      {
        correo,
        contrasena: datos.contrasena,
      },
      false
    )

  if (
    !respuesta ||
    typeof respuesta.mensaje !== 'string'
  ) {
    throw new Error(
      'No se pudo confirmar la solicitud de registro.'
    )
  }

  return respuesta
}

// ==========================================
// COMPATIBILIDAD CON COMPONENTES ANTERIORES
// ==========================================

export const verificarCodigoRegistro: (
  datos: VerificarCodigoRequest
) => Promise<VerificarCodigoResponse> = async () => {

  throw new Error(
    'La verificación se realiza mediante ' +
    'el enlace enviado a tu correo electrónico.'
  )
}

// ==========================================
// CREAR CUENTA DEFINITIVA
// ==========================================

export async function crearCuentaRegistro(
  datos: CrearCuentaRequest
): Promise<CrearCuentaResponse> {

  if (
    typeof datos.accessToken !== 'string' ||
    !datos.accessToken.trim() ||
    datos.accessToken.length > 8192
  ) {
    throw new Error(
      'Debes confirmar tu correo electrónico.'
    )
  }

  const datosCliente = validarDatosCliente(
    datos.datosCliente
  )

  const respuesta =
    await apiPost<CrearCuentaResponse>(
      '/api/auth/registro/crear-cuenta',
      {
        accessToken: datos.accessToken.trim(),
        datosCliente,
      },
      false
    )

  if (
    !respuesta ||
    respuesta.creado !== true
  ) {
    throw new Error(
      respuesta?.mensaje ||
      'No se pudo completar el registro.'
    )
  }

  return respuesta
}
