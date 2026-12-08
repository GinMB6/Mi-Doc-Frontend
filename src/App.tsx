import { Suspense } from 'react'
import AppRouter from './routes/AppRouter'
import { CargandoRuta, LimiteCargaRuta } from './routes/CargaRuta'

function App() {
  return (
    <LimiteCargaRuta>
      <Suspense fallback={<CargandoRuta />}>
        <AppRouter />
      </Suspense>
    </LimiteCargaRuta>
  )
}

export default App
