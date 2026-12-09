import { useState } from 'react'
import type { DatosClienteNuevo } from '../services/promotorService'
import { fechaActualLima } from '../services/clienteService'

interface Props {
  dni: string
  claseFormulario: string
  claseBoton: string
  registrar: (datos: DatosClienteNuevo) => Promise<unknown>
  creado: () => void
}

export default function CrearClientePersonal({
  dni, claseFormulario, claseBoton, registrar, creado,
}: Props) {
  const [abierto, setAbierto] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')

  if (!abierto) {
    return (
      <button type="button" className={claseBoton} onClick={() => setAbierto(true)}>
        Registrar cliente
      </button>
    )
  }

  return (
    <form onSubmit={async evento => {
      evento.preventDefault()
      if (ocupado) return
      const datos = new FormData(evento.currentTarget)
      setOcupado(true)
      setError('')
      try {
        await registrar({
          dni,
          nombres: String(datos.get('nombres')),
          apellidos: String(datos.get('apellidos')),
          correo: String(datos.get('correo')),
          telefono: String(datos.get('telefono')),
          fechaNacimiento: String(datos.get('fechaNacimiento')),
        })
        setAbierto(false)
        creado()
      } catch (fallo) {
        setError(fallo instanceof Error ? fallo.message : 'No se pudo registrar al cliente.')
      } finally {
        setOcupado(false)
      }
    }}>
      <h3>Registrar cliente con DNI {dni}</h3>
      <fieldset className={claseFormulario} disabled={ocupado}>
        <label>Nombres<input name="nombres" maxLength={100} required /></label>
        <label>Apellidos<input name="apellidos" maxLength={100} required /></label>
        <label>Correo<input name="correo" type="email" maxLength={254} required /></label>
        <label>Teléfono<input name="telefono" type="tel" maxLength={20} /></label>
        <label>Fecha de nacimiento<input name="fechaNacimiento" type="date" max={fechaActualLima()} required /></label>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <button type="submit" className={claseBoton} disabled={ocupado}>
        {ocupado ? 'Registrando…' : 'Guardar cliente'}
      </button>
      <button type="button" className={claseBoton} disabled={ocupado}
        onClick={() => { setAbierto(false); setError('') }}>
        Volver
      </button>
    </form>
  )
}