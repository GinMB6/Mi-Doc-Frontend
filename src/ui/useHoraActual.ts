import { useEffect, useState } from 'react'

export function useHoraActual() {
  const [horaActual, establecerHoraActual] = useState(Date.now)

  useEffect(() => {
    function actualizarHora() {
      establecerHoraActual(Date.now())
    }

    const intervalo = window.setInterval(actualizarHora, 15_000)
    document.addEventListener('visibilitychange', actualizarHora)
    return () => {
      window.clearInterval(intervalo)
      document.removeEventListener('visibilitychange', actualizarHora)
    }
  }, [])

  return horaActual
}
