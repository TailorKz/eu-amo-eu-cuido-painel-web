import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { aplicarTema, lerTemaSalvo } from './hooks/useTema'

// Aplica o tema salvo antes do primeiro render para evitar o "flash" de tema
// claro ao abrir a aplicação com o tema escuro já salvo no localStorage.
aplicarTema(lerTemaSalvo())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
