import { useState } from 'react'
import {
  CalendarDays,
  Mail,
  Phone,
  Search,
  ShoppingBag,
  UserRound,
  ClipboardList,
} from 'lucide-react'
import {
  useNavigate,
  useSearchParams,
} from 'react-router-dom'

import PromotorLayout from '../components/PromotorLayout'
import {
  promotorService,
} from '../../../services/promotorService'
import type {
  ResultadoCliente,
} from '../../../services/promotorService'

import '../styles/PromotorPages.css'

function PromotorClientesPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const [dni, setDni] = useState(
    params.get('dni') ?? ''
  )

  const [resultado, setResultado] =
    useState<ResultadoCliente | null>(null)

  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  async function buscar() {
    setError('')
    setResultado(null)

    if (!/^\d{8}$/.test(dni)) {
      setError('Ingresa un DNI válido de 8 dígitos.')
      return
    }

    setCargando(true)

    try {
      setResultado(
        await promotorService.buscarCliente(dni)
      )
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo consultar al cliente.'
      )
    } finally {
      setCargando(false)
    }
  }

  const usuario = resultado?.cliente.usuario

  return (
    <PromotorLayout>
      <div className="promotor-page">
        <section className="promotor-heading">
          <div>
            <span>Atención al cliente</span>
            <h1>Clientes</h1>
            <p>
              Identifica al cliente antes de registrar
              una nueva adquisición.
            </p>
          </div>

          <div className="promotor-heading-icon">
            <UserRound size={25} />
          </div>
        </section>

        <section className="promotor-section-card">
          <div className="promotor-section-heading">
            <h2>Buscar cliente</h2>
          </div>

          <form
            className="promotor-dni-search compact"
            onSubmit={(e) => {
              e.preventDefault()
              void buscar()
            }}
          >
            <input
              value={dni}
              maxLength={8}
              inputMode="numeric"
              placeholder="DNI del cliente"
              aria-label="DNI del cliente"
              disabled={cargando}
              onChange={(e) => {
                setDni(
                  e.target.value.replace(/\D/g, '')
                )
                setResultado(null)
                setError('')
              }}
            />

            <button
              type="submit"
              disabled={cargando}
            >
              <Search size={17} />
              {cargando ? 'Buscando...' : 'Buscar'}
            </button>
          </form>

          {error && (
            <p role="alert">{error}</p>
          )}
        </section>

        {resultado && usuario && (
          <>
            <section className="promotor-section-card">
              <div className="promotor-section-heading">
                <span>Cliente identificado</span>
                <h2>
                  {usuario.nombres} {usuario.apellidos}
                </h2>
              </div>

              <div className="promotor-form-grid">
                <label>
                  DNI
                  <input value={usuario.dni} readOnly />
                </label>

                <label>
                  <Mail size={16} /> Correo
                  <input
                    value={usuario.correo}
                    readOnly
                  />
                </label>

                <label>
                  <Phone size={16} /> Teléfono
                  <input
                    value={usuario.telefono ?? 'No registrado'}
                    readOnly
                  />
                </label>

                <label>
                  <CalendarDays size={16} />
                  Fecha de nacimiento
                  <input
                    value={
                      resultado.cliente.fecha_nacimiento
                      ?? 'No registrada'
                    }
                    readOnly
                  />
                </label>
              </div>
            </section>

            <section className="promotor-section-card">
              <div className="promotor-section-heading">
                <h2>Resumen del cliente</h2>
              </div>

              <div className="promotor-form-grid">
                <label>
                  Consultas adquiridas
                  <input
                    value={resultado.consultas.length}
                    readOnly
                  />
                </label>

                <label>
                  Consultas disponibles
                  <input
                    value={
                      resultado.consultas.filter(
                        (c) =>
                          c.estado_consulta === 'DISPONIBLE'
                      ).length
                    }
                    readOnly
                  />
                </label>

                <label>
                  Citas agendadas
                  <input
                    value={
                      resultado.citas.filter(
                        (c) => c.estado === 'AGENDADA'
                      ).length
                    }
                    readOnly
                  />
                </label>
              </div>

              <div className="promotor-success-actions">
                <button
                  className="promotor-primary-button"
                  onClick={() =>
                    navigate(
                      `/promotor/compras?dni=${usuario.dni}`
                    )
                  }
                >
                  <ShoppingBag size={17} />
                  Registrar compra
                </button>

                <button
                  className="promotor-secondary-button"
                  onClick={() =>
                    navigate(
                      `/promotor/consultas?dni=${usuario.dni}`
                    )
                  }
                >
                  <ClipboardList size={17} />
                  Ver consultas
                </button>

                <button
                  className="promotor-secondary-button"
                  onClick={() =>
                    navigate(
                      `/promotor/agendamiento?dni=${usuario.dni}`
                    )
                  }
                >
                  <CalendarDays size={17} />
                  Agendar cita
                </button>
              </div>
            </section>
          </>
        )}
      </div>
    </PromotorLayout>
  )
}

export default PromotorClientesPage