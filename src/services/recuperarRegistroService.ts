import { createClient } from '@supabase/supabase-js'
import { crearCuentaRegistro, validarDatosCliente } from './registroService'
import type { DatosClienteRegistro, RegistroPendiente } from '../types/registro'

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  { auth: { persistSession: false, detectSessionInUrl: false,
    autoRefreshToken: false, storageKey: 'midoc-registro-auth' } }
)
const CLAVE = 'midoc_registro_pendiente'
const DURACION = 30 * 60 * 1000

export function eliminarRegistro() {
  sessionStorage.removeItem(CLAVE)
  localStorage.removeItem(CLAVE)
}

export function guardarRegistro(datos: DatosClienteRegistro) {
  const pendiente: RegistroPendiente = {
    datos: validarDatosCliente(datos), vence: Date.now() + DURACION,
  }
  localStorage.removeItem(CLAVE)
  sessionStorage.setItem(CLAVE, JSON.stringify(pendiente))
}

export function obtenerRegistroPendiente(): DatosClienteRegistro | null {
  try {
    localStorage.removeItem(CLAVE)
    const raw = sessionStorage.getItem(CLAVE)
    if (!raw) return null
    const pendiente = JSON.parse(raw) as RegistroPendiente
    if (!Number.isFinite(pendiente.vence) || Date.now() >= pendiente.vence) {
      eliminarRegistro()
      return null
    }
    return validarDatosCliente(pendiente.datos)
  } catch {
    eliminarRegistro()
    return null
  }
}

async function completar(token: string, datos: DatosClienteRegistro) {
  const resultado = await crearCuentaRegistro({ accessToken: token, datosCliente: datos })
  eliminarRegistro()
  return resultado.mensaje
}

let confirmacion: Promise<string> | null = null

function leerConfirmacionRegistro() {
  const hash = new URLSearchParams(window.location.hash.slice(1))
  const query = new URLSearchParams(window.location.search)
  const token = hash.get('access_token')
  const tipo = hash.get('type')
  const error = hash.has('error') || hash.has('error_description') ||
    query.has('error') || query.has('error_description')
  return { token, tipo, error, solicitada: Boolean(token || error || query.has('code')) }
}

export function hayConfirmacionRegistro() {
  return confirmacion !== null || leerConfirmacionRegistro().solicitada
}

export function procesarConfirmacionRegistro(): Promise<string> | null {
  if (confirmacion) return confirmacion
  const { token, tipo, error, solicitada } = leerConfirmacionRegistro()
  if (!solicitada) return null
  window.history.replaceState(window.history.state, '', window.location.pathname)
  confirmacion = (async () => {
    if (error || !token || tipo !== 'signup') {
      throw new Error('El enlace no pudo utilizarse. Si ya confirmaste tu correo, vuelve a la pestaña original y completa el registro.')
    }
    const pendiente = obtenerRegistroPendiente()
    if (!pendiente) {
      throw new Error('Vuelve a la pestaña donde iniciaste el registro y pulsa «Ya confirmé mi correo». Si expiró, inicia nuevamente el formulario.')
    }
    return completar(token, pendiente)
  })().finally(() => {
    confirmacion = null
  })
  return confirmacion
}

export async function recuperarRegistro(contrasena: string): Promise<string> {
  const pendiente = obtenerRegistroPendiente()
  if (!pendiente) throw new Error('El registro pendiente expiró. Inicia nuevamente el formulario.')
  const { data, error } = await supabase.auth.signInWithPassword({
    email: pendiente.correo, password: contrasena,
  })
  if (error || !data.session?.access_token) {
    throw new Error('No se pudo iniciar sesión. Confirma tu correo y comprueba tu contraseña.')
  }
  try {
    return await completar(data.session.access_token, pendiente)
  } finally {
    try { await supabase.auth.signOut({ scope: 'local' }) } catch { /* sesión no persistente */ }
  }
}
