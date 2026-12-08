interface PropiedadesErrorCampo {
  campo: string
  mensaje?: string
}

export default function ErrorCampo({ campo, mensaje }: PropiedadesErrorCampo) {
  if (!mensaje) return null

  return <p id={`${campo}-error`} className="error-campo">{mensaje}</p>
}
