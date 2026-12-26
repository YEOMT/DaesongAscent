import { createRoot } from 'react-dom/client'
import '@fontsource-variable/noto-sans-kr'
import '@fontsource/black-han-sans/korean.css'
import '@fontsource/black-han-sans/latin.css'
import './ui/base.css'
import './ui/battle.css'
import { App } from './app/App'
createRoot(document.getElementById('root')!).render(<App />)
