import { queryOptions } from '@tanstack/react-query'
import { apiGet, contextoSesion } from './api'
import { queryClient } from './queryClient'

export function opcionesConsulta<T>(ruta: string, staleTime: number) {
  return queryOptions({
    queryKey: ['api', contextoSesion(), ruta],
    queryFn: () => apiGet<T>(ruta),
    staleTime,
  })
}

export function consultar<T>(ruta: string, staleTime: number) {
  return queryClient.fetchQuery(opcionesConsulta<T>(ruta, staleTime))
}

export async function modificar<T>(
  operacion: () => Promise<T>,
  recursos: string[],
) {
  const contexto = contextoSesion()
  const resultado = await operacion()
  if (
    contexto === contextoSesion() &&
    (typeof resultado !== 'object' || resultado === null ||
      !('exito' in resultado) || resultado.exito !== false)
  ) {
    const filtros = {
      predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
        queryKey[0] === 'api' && queryKey[1] === contexto &&
        typeof queryKey[2] === 'string' &&
        recursos.some(recurso => {
          const ruta = String(queryKey[2]).split('?')[0]
          return ruta === recurso || ruta.startsWith(recurso + '/')
        }),
    }
    // Only stop reads whose result could predate this write.
    await queryClient.cancelQueries(
      { ...filtros, fetchStatus: 'fetching' },
      { silent: true, revert: true },
    )
    await queryClient.invalidateQueries(filtros, { cancelRefetch: false })
  }
  return resultado
}