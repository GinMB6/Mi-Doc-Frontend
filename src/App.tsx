import AppRouter from './routes/AppRouter'
import { LimiteCargaRuta } from './routes/CargaRuta'

function App() {
  return (
    <LimiteCargaRuta>
      <AppRouter />
    </LimiteCargaRuta>
  )
}

export default App