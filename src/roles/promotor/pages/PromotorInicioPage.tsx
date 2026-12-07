import { useState } from 'react'
import {
  ArrowRight,
  CalendarPlus,
  ClipboardList,
  Search,
  ShoppingBag,
  Users,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import PromotorLayout from '../components/PromotorLayout'
import { obtenerSesion } from '../../../services/api'
import '../styles/PromotorPages.css'

function PromotorInicioPage() {
  const navigate = useNavigate()
  const usuario = obtenerSesion()?.usuario

  const [dni, setDni] = useState('')
  const [error, setError] = useState('')

  const buscarCliente = () => {
    if (!/^\d{8}$/.test(dni)) {
      setError('Ingresa un DNI válido de 8 dígitos.')
      return
    }

    setError('')

    navigate(
      `/promotor/clientes?dni=${encodeURIComponent(dni)}`,
    )
  }

  return (
    <PromotorLayout>
      <div className="promotor-page">
        <section className="promotor-heading">
          <div>
            <span>Portal Promotor BCP</span>

            <h1>
              Bienvenido, {usuario?.nombres ?? 'Promotor'}
            </h1>

            <p>
              Registra clientes, compras de consultas
              y brinda asistencia para el agendamiento.
            </p>
          </div>
        </section>

        <section className="promotor-search-card">
          <div className="promotor-search-copy">
            <div className="promotor-search-icon">
              <Search size={23} />
            </div>

            <div>
              <span>Atención rápida</span>
              <h2>Buscar cliente por DNI</h2>

              <p>
                Comprueba si el cliente ya está
                registrado antes de registrar
                una nueva compra.
              </p>
            </div>
          </div>

          <form
            className="promotor-dni-search"
            onSubmit={(event) => {
              event.preventDefault()
              buscarCliente()
            }}
          >
            <input
              type="text"
              inputMode="numeric"
              maxLength={8}
              placeholder="DNI del cliente"
              aria-label="DNI del cliente"
              value={dni}
              onChange={(event) => {
                setDni(
                  event.target.value.replace(/\D/g, '')
                )
                setError('')
              }}
            />

            <button type="submit">
              <Search size={17} />
              Buscar
            </button>
          </form>

          {error && (
            <p role="alert">{error}</p>
          )}
        </section>

        <section className="promotor-section-card">
          <div className="promotor-section-heading">
            <span>Operaciones</span>
            <h2>Acciones rápidas</h2>
          </div>

          <div className="promotor-actions-grid">
            <button
              type="button"
              onClick={() =>
                navigate('/promotor/clientes')
              }
            >
              <Users size={22} />

              <div>
                <strong>Buscar cliente</strong>
                <span>
                  Consultar información del cliente
                </span>
              </div>

              <ArrowRight size={17} />
            </button>

            <button
              type="button"
              onClick={() =>
                navigate('/promotor/compras')
              }
            >
              <ShoppingBag size={22} />

              <div>
                <strong>Registrar compra</strong>
                <span>
                  Registrar una consulta adquirida
                  y su pago POS
                </span>
              </div>

              <ArrowRight size={17} />
            </button>

            <button
              type="button"
              onClick={() =>
                navigate('/promotor/consultas')
              }
            >
              <ClipboardList size={22} />

              <div>
                <strong>Consultar adquisiciones</strong>
                <span>
                  Revisar estado, pago y vigencia
                </span>
              </div>

              <ArrowRight size={17} />
            </button>

            <button
              type="button"
              onClick={() =>
                navigate('/promotor/agendamiento')
              }
            >
              <CalendarPlus size={22} />

              <div>
                <strong>Agendar consulta</strong>
                <span>
                  Consultar disponibilidad médica
                  y reservar una cita
                </span>
              </div>

              <ArrowRight size={17} />
            </button>
          </div>
        </section>

        <section className="promotor-section-card">
          <div className="promotor-section-heading">
            <span>Información importante</span>
            <h2>Consideraciones de atención</h2>
          </div>

          <div className="promotor-purchase-note">
            <p>
              Las consultas tienen una vigencia de
              un mes desde su adquisición.
            </p>

            <p>
              Los pagos realizados mediante POS BCP
              requieren número de operación y voucher.
            </p>

            <p>
              El cliente debe llegar 20 minutos antes
              de su cita.
            </p>
          </div>
        </section>
      </div>
    </PromotorLayout>
  )
}

export default PromotorInicioPage