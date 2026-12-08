import { useLayoutEffect, useRef, type ReactNode } from 'react'

interface PropiedadesDialogo {
  className: string
  tituloId: string
  alCerrar: () => void
  ocupado?: boolean
  children: ReactNode
}

export default function DialogoModal({
  className,
  tituloId,
  alCerrar,
  ocupado = false,
  children,
}: PropiedadesDialogo) {
  const referencia = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const dialogo = referencia.current
    if (!dialogo) return

    dialogo.showModal()
    return () => {
      if (dialogo.open) dialogo.close()
    }
  }, [])

  return (
    <dialog
      ref={referencia}
      className={`dialogo-midoc ${className}`}
      aria-labelledby={tituloId}
      onCancel={(evento) => {
        if (ocupado) evento.preventDefault()
      }}
      onClose={(evento) => {
        if (!evento.currentTarget.open) alCerrar()
      }}
    >
      {children}
    </dialog>
  )
}
