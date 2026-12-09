import { useState } from 'react'
import {
  CalendarPlus,
  CheckCircle2,
  CreditCard,
  Search,
  ShoppingBag,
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

type EstadoPago = 'PAGADA' | 'PENDIENTE'

function PromotorComprasPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [dni, setDni] = useState(
    searchParams.get('dni') ?? ''
  )

  const [cliente, setCliente] =
    useState<ResultadoCliente | null>(null)

  const [precio, setPrecio] = useState(38)

  const [estadoPago, setEstadoPago] =
    useState<EstadoPago>('PAGADA')

  const [numeroOperacion, setNumeroOperacion] =
    useState('')

  const [voucher, setVoucher] =
    useState<File | null>(null)

  const [idConsulta, setIdConsulta] =
    useState<number | null>(null)

  const [registrado, setRegistrado] =
    useState(false)

  const [cargando, setCargando] =
    useState(false)

  const [error, setError] = useState('')

  const [pagoReal, setPagoReal] =
    useState<EstadoPago>('PENDIENTE')

  const buscarCliente = async () => {
    setError('')
    setCliente(null)

    if (!/^\d{8}$/.test(dni)) {
      setError('Ingresa un DNI válido de 8 dígitos.')
      return
    }

    setCargando(true)

    try {
      const resultado =
        await promotorService.buscarCliente(dni)

      setCliente(resultado)
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo buscar al cliente.'
      )
    } finally {
      setCargando(false)
    }
  }

  const registrarCompra = async () => {
    if (!cliente || cargando) return

    setError('')

    if (estadoPago === 'PAGADA') {
      if (!/^[a-zA-Z0-9-]{1,50}$/.test(
        numeroOperacion.trim()
      )) {
        setError('Ingresa un número de operación válido.')
        return
      }

      if (!voucher) {
        setError('Debes adjuntar la fotografía del voucher.')
        return
      }

      if (voucher.size > 5 * 1024 * 1024) {
        setError('El voucher no debe superar los 5 MB.')
        return
      }
    }

    setCargando(true)

    try {
      let consultaActual = idConsulta

      if (!consultaActual) {
        const compra =
          await promotorService.registrarCompra(
            cliente.cliente.id_cliente,
            precio
          )

        if (!compra.id_consulta) {
          throw new Error(
            'No se recibió el identificador de la consulta.'
          )
        }

        consultaActual = compra.id_consulta

        setIdConsulta(consultaActual)
        setPagoReal('PENDIENTE')
      }

      if (estadoPago === 'PAGADA' && voucher) {
        const pago = await promotorService.confirmarPago(
          consultaActual,
          numeroOperacion,
          voucher
        )

        if (!pago.exito) throw new Error(pago.mensaje ?? 'No se confirmó el pago POS.')
        setPagoReal('PAGADA')
      }

      setRegistrado(true)
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'No se pudo completar la compra.'
      )
    } finally {
      setCargando(false)
    }
  }

  const reiniciar = () => {
    setRegistrado(false)
    setCliente(null)
    setDni('')
    setPrecio(38)
    setEstadoPago('PAGADA')
    setNumeroOperacion('')
    setVoucher(null)
    setIdConsulta(null)
    setPagoReal('PENDIENTE')
    setError('')
  }

  if (registrado) {
    return (
      <PromotorLayout>
        <div className="promotor-page">
          <section className="promotor-success-card">
            <div className="promotor-success-icon">
              <CheckCircle2 size={34} />
            </div>

            <span>Registro completado</span>

            <h1>Consulta registrada correctamente</h1>

            <p>
              Consulta N.º {idConsulta}
            </p>

            <p>
              Estado de pago:{' '}
              <strong>
                {pagoReal === 'PAGADA'
                  ? 'Pagada'
                  : 'Pendiente'}
              </strong>
            </p>

            <div className="promotor-success-actions">
              <button
                type="button"
                className="promotor-secondary-button"
                onClick={reiniciar}
              >
                Registrar otra compra
              </button>

              <button
                type="button"
                className="promotor-primary-button"
                onClick={() =>
                  navigate(
                    `/promotor/agendamiento?dni=${dni}&consulta=${idConsulta}`
                  )
                }
              >
                <CalendarPlus size={16} />
                Agendar ahora
              </button>
            </div>

            <small>
              El cliente podrá agendar posteriormente
              desde su perfil.
            </small>
          </section>
        </div>
      </PromotorLayout>
    )
  }

  return (
    <PromotorLayout>
      <div className="promotor-page">

        <section className="promotor-heading">
          <div>
            <span>Adquisición de consulta</span>
            <h1>Registrar compra</h1>
            <p>
              Registra una consulta adquirida y asóciala
              al cliente correspondiente.
            </p>
          </div>

          <div className="promotor-heading-icon">
            <ShoppingBag size={25} />
          </div>
        </section>

        {error && (
          <section
            className="promotor-section-card"
            role="alert"
          >
            <strong>{error}</strong>

            {idConsulta && (
              <p>
                La consulta N.º {idConsulta} ya fue
                registrada. Puedes reintentar la
                confirmación del pago sin crear otra compra.
              </p>
            )}
          </section>
        )}

        <section className="promotor-section-card">
          <div className="promotor-section-heading">
            <span>Paso 1</span>
            <h2>Identificar cliente</h2>
          </div>

          <div className="promotor-dni-search compact">
            <input
              type="text"
              inputMode="numeric"
              maxLength={8}
              placeholder="DNI del cliente"
              aria-label="DNI del cliente"
              value={dni}
              disabled={cargando || idConsulta !== null}
              onChange={(event) => {
                setDni(
                  event.target.value.replace(/\D/g, '')
                )
                setCliente(null)
                setError('')
              }}
            />

            <button
              type="button"
              disabled={cargando || idConsulta !== null}
              onClick={buscarCliente}
            >
              <Search size={17} />
              {cargando && !cliente
                ? 'Buscando...'
                : 'Buscar cliente'}
            </button>
          </div>

          {cliente && (
            <div className="promotor-client-found">
              <div>
                <span>Cliente encontrado</span>

                <strong>
                  {cliente.cliente.usuario.nombres}{' '}
                  {cliente.cliente.usuario.apellidos}
                </strong>

                <p>DNI {cliente.cliente.usuario.dni}</p>
              </div>

              <CheckCircle2 size={22} />
            </div>
          )}
        </section>

        {cliente && (
          <>
            <section className="promotor-section-card">
              <div className="promotor-section-heading">
                <span>Paso 2</span>
                <h2>Datos de la adquisición</h2>
              </div>

              <div className="promotor-form-grid">
                <label>
                  Canal de adquisición
                  <input value="BCP" readOnly />
                </label>

                <label>
                  Precio de la consulta

                  <select
                    value={precio}
                    disabled={
                      cargando || idConsulta !== null
                    }
                    onChange={(event) =>
                      setPrecio(Number(event.target.value))
                    }
                  >
                    <option value={38}>
                      Consulta general — S/ 38.00
                    </option>

                    <option value={30}>
                      Nutrición — S/ 30.00
                    </option>

                    <option value={65}>
                      Psiquiatría — S/ 65.00
                    </option>
                  </select>
                </label>

                <label>
                  Fecha de adquisición

                  <input
                    value={
                      new Date().toLocaleDateString(
                        'es-PE',
                        { timeZone: 'America/Lima' }
                      )
                    }
                    readOnly
                  />
                </label>
              </div>
            </section>

            <section className="promotor-section-card">
              <div className="promotor-section-heading">
                <span>Paso 3</span>
                <h2>Estado del pago</h2>
              </div>

              <div className="promotor-payment-options">
                <button
                  type="button"
                  disabled={cargando}
                  aria-pressed={estadoPago === 'PAGADA'}
                  className={
                    estadoPago === 'PAGADA'
                      ? 'selected paid'
                      : ''
                  }
                  onClick={() => setEstadoPago('PAGADA')}
                >
                  <CheckCircle2 size={21} />

                  <div>
                    <strong>Pagada</strong>
                    <span>
                      Pago realizado mediante POS BCP.
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={cargando}
                  aria-pressed={
                    estadoPago === 'PENDIENTE'
                  }
                  className={
                    estadoPago === 'PENDIENTE'
                      ? 'selected pending'
                      : ''
                  }
                  onClick={() =>
                    setEstadoPago('PENDIENTE')
                  }
                >
                  <CreditCard size={21} />

                  <div>
                    <strong>Pendiente</strong>
                    <span>
                      El cliente todavía no realizó el pago.
                    </span>
                  </div>
                </button>
              </div>

              {estadoPago === 'PAGADA' && (
                <div className="promotor-form-grid">
                  <label>
                    Número de operación *

                    <input
                      type="text"
                      maxLength={50}
                      value={numeroOperacion}
                      disabled={cargando}
                      placeholder="Número del voucher POS"
                      onChange={(event) =>
                        setNumeroOperacion(
                          event.target.value
                        )
                      }
                    />
                  </label>

                  <label>
                    Fotografía del voucher *

                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={cargando}
                      onChange={(event) =>
                        setVoucher(
                          event.target.files?.[0] ?? null
                        )
                      }
                    />

                    <small>
                      JPG, PNG o WEBP. Máximo 5 MB.
                    </small>
                  </label>
                </div>
              )}

              <div className="promotor-purchase-note">
                La consulta tendrá una vigencia de un mes
                desde su adquisición. El cliente podrá
                agendar posteriormente.
              </div>
            </section>

            <div className="promotor-final-action">
              <button
                type="button"
                className="promotor-primary-button large"
                disabled={cargando}
                onClick={registrarCompra}
              >
                <ShoppingBag size={17} />

                {cargando
                  ? 'Procesando...'
                  : idConsulta
                    ? 'Completar registro'
                    : 'Registrar consulta adquirida'}
              </button>
            </div>
          </>
        )}
      </div>
    </PromotorLayout>
  )
}

export default PromotorComprasPage