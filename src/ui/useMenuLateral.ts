import { useCallback, useLayoutEffect, useRef, useState } from 'react'

export function useMenuLateral(menuId: string, anchoMaximo: number) {
  const [menuAbierto, establecerMenuAbierto] = useState(false)
  const botonMenu = useRef<HTMLButtonElement>(null)

  const cerrarMenu = useCallback(() => {
    if (!menuAbierto) return
    establecerMenuAbierto(false)
    requestAnimationFrame(() => botonMenu.current?.focus({ preventScroll: true }))
  }, [menuAbierto])

  useLayoutEffect(() => {
    if (!menuAbierto) return

    const consulta = matchMedia(`(max-width: ${anchoMaximo}px)`)
    const menu = document.getElementById(menuId)
    const enlace = menu?.querySelector<HTMLElement>('a[aria-current="page"]')
      ?? menu?.querySelector<HTMLElement>('nav a')
    enlace?.focus({ preventScroll: true })

    function alCambiarAncho(evento: MediaQueryListEvent) {
      if (!evento.matches) establecerMenuAbierto(false)
    }

    function alPulsarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        evento.preventDefault()
        cerrarMenu()
      }
    }

    consulta.addEventListener('change', alCambiarAncho)
    document.addEventListener('keydown', alPulsarTecla)
    return () => {
      consulta.removeEventListener('change', alCambiarAncho)
      document.removeEventListener('keydown', alPulsarTecla)
    }
  }, [anchoMaximo, cerrarMenu, menuAbierto, menuId])

  function alternarMenu() {
    if (menuAbierto) cerrarMenu()
    else establecerMenuAbierto(true)
  }

  return { menuAbierto, botonMenu, cerrarMenu, alternarMenu }
}
