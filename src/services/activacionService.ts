import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: false,
      detectSessionInUrl: false,
      autoRefreshToken: false,
      storageKey: 'midoc-activacion-temporal',
    },
  }
)

let inicializacion: Promise<void> | null = null

export function prepararActivacion(): Promise<void> {
  if (!inicializacion) {
    inicializacion = validarEnlace()
  }

  return inicializacion
}

async function validarEnlace(): Promise<void> {
  const parametros = new URLSearchParams(
    window.location.hash.substring(1)
  )

  const accessToken = parametros.get('access_token')
  const refreshToken = parametros.get('refresh_token')
  const tipo = parametros.get('type')

  window.history.replaceState(
    null,
    '',
    window.location.pathname
  )

  if (
    tipo !== 'invite' ||
    !accessToken ||
    !refreshToken
  ) {
    throw new Error(
      'El enlace de activación es inválido o ha expirado.'
    )
  }

  const { data, error } =
    await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    })

  if (error || !data.session) {
    throw new Error(
      'No se pudo validar la invitación.'
    )
  }

  const usuario = await supabase.auth.getUser()

  if (
    usuario.error ||
    !usuario.data.user?.email_confirmed_at
  ) {
    await supabase.auth.signOut({
      scope: 'local',
    })

    throw new Error(
      'No se pudo verificar la cuenta.'
    )
  }
}

export function validarNuevaContrasena(
  contrasena: string
): string | null {
  if (contrasena.length < 8) {
    return 'Utiliza al menos 8 caracteres.'
  }

  if (contrasena.length > 72) {
    return 'Utiliza como máximo 72 caracteres.'
  }

  if (!/[A-Z]/.test(contrasena)) {
    return 'Incluye al menos una mayúscula.'
  }

  if (!/[a-z]/.test(contrasena)) {
    return 'Incluye al menos una minúscula.'
  }

  if (!/\d/.test(contrasena)) {
    return 'Incluye al menos un número.'
  }

  return null
}

export async function activarCuenta(
  contrasena: string
): Promise<void> {
  const validacion =
    validarNuevaContrasena(contrasena)

  if (validacion) {
    throw new Error(validacion)
  }

  await prepararActivacion()

  const { error } = await supabase.auth.updateUser({
    password: contrasena,
  })

  if (error) {
    throw new Error(
      'No se pudo establecer la contraseña. ' +
      'Verifica que la invitación siga vigente.'
    )
  }

  await supabase.auth.signOut({
    scope: 'local',
  })
}