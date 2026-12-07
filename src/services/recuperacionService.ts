import { createClient } from '@supabase/supabase-js'

import {
  validarNuevaContrasena,
} from './activacionService'

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: false,
      detectSessionInUrl: false,
      autoRefreshToken: false,
      storageKey: 'midoc-recuperacion-temporal',
    },
  }
)

let inicializacion: Promise<void> | null = null

export function prepararRecuperacion(): Promise<void> {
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
    tipo !== 'recovery' ||
    !accessToken ||
    !refreshToken
  ) {
    throw new Error(
      'El enlace de recuperación es inválido o ha expirado.'
    )
  }

  const { data, error } =
    await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    })

  if (error || !data.session) {
    throw new Error(
      'No se pudo validar el enlace de recuperación.'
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
      'No se pudo verificar tu identidad.'
    )
  }
}

export async function restablecerContrasena(
  contrasena: string
): Promise<void> {
  const validacion =
    validarNuevaContrasena(contrasena)

  if (validacion) {
    throw new Error(validacion)
  }

  await prepararRecuperacion()

  const { error } = await supabase.auth.updateUser({
    password: contrasena,
  })

  if (error) {
    throw new Error(
      'No se pudo actualizar la contraseña. ' +
      'Verifica que el enlace siga vigente y utiliza ' +
      'una contraseña diferente a la anterior.'
    )
  }

  await supabase.auth.signOut({
    scope: 'global',
  })
}