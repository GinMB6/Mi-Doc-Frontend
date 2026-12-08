import { useState } from 'react'

type ErroresCampos<Campo extends string> = Partial<Record<Campo, string>>

export function enfocarElemento(identificador: string, posicion?: ScrollLogicalPosition) {
  requestAnimationFrame(() => {
    const elemento = document.getElementById(identificador)
    elemento?.focus({ preventScroll: Boolean(posicion) })
    if (posicion) elemento?.scrollIntoView({ block: posicion })
  })
}

export function useErroresCampos<Campo extends string>() {
  const [errores, establecerErrores] = useState<ErroresCampos<Campo>>({})

  function mostrarErrores(nuevosErrores: ErroresCampos<Campo>) {
    establecerErrores(nuevosErrores)
    const primerCampo = (Object.keys(nuevosErrores) as Campo[])
      .find(campo => nuevosErrores[campo])

    if (primerCampo) enfocarElemento(primerCampo)
    return Boolean(primerCampo)
  }

  function limpiarError(campo: Campo) {
    establecerErrores(anteriores => (
      anteriores[campo] ? { ...anteriores, [campo]: undefined } : anteriores
    ))
  }

  function describirCampo(campo: Campo, ayuda?: string) {
    const descripcion = [
      ayuda,
      errores[campo] ? `${campo}-error` : undefined,
    ].filter(Boolean).join(' ')

    return {
      'aria-invalid': Boolean(errores[campo]),
      'aria-describedby': descripcion || undefined,
    }
  }

  return { errores, mostrarErrores, limpiarError, describirCampo }
}
