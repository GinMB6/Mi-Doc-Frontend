import { Component, type ReactNode } from 'react'

export function CargandoRuta() {
  return (
    <main className="estado-ruta">
      <p role="status">Cargando página…</p>
    </main>
  )
}

export class LimiteCargaRuta extends Component<{ children: ReactNode }> {
  state = { fallo: false }

  static getDerivedStateFromError() {
    return { fallo: true }
  }

  render() {
    if (!this.state.fallo) return this.props.children

    return (
      <main className="estado-ruta">
        <h1>No se pudo cargar la página</h1>
        <button type="button" onClick={() => window.location.reload()}>
          Volver a cargar
        </button>
      </main>
    )
  }
}
