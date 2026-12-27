import { createRoot } from 'react-dom/client'
import './ui/base.css'
import './ui/battle.css'
import { App } from './app/App'
import './ui/mintCassette/theme'
createRoot(document.getElementById('root')!).render(<App />)
