import { createRoot } from 'react-dom/client'
import './ui/base.css'
import './ui/battle.css'
import { App } from './app/App'
import './ui/mintCassette/theme'
import { bootStorage } from './run/storage'
import './app/management.css'

const root = createRoot(document.getElementById('root')!)
async function mount() {
  try {
    await bootStorage()
    root.render(<App />)
  } catch {
    root.render(
      <main className="storage-retry" data-mint-panel="">
        <p role="alert">기록을 복구하는 중입니다. 저장소 권한과 공간을 확인해 주세요.</p>
        <button onClick={() => void mount()}>다시 시도</button>
      </main>,
    )
  }
}
void mount()
