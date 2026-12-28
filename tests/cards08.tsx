import { createRoot } from 'react-dom/client'
import { Card041, handView } from '../src/ui/Card041'
import { runRuleset07, runRuleset08 } from '../src/core'
import copy from '../src/data08/card-copy.ko.json'
import '../src/ui/base.css'
import '../src/ui/battle.css'
import '../src/ui/mintCassette/theme'
import { prepare076 } from './verify076-fixtures'

function Palette() {
  const ids = [
    'KO01',
    'EN01',
    'MA01',
    'TE01',
    'HI01',
    'SO01',
    'HI_MA',
    'MA_TE',
    'HI_SO',
    'SO_MA',
    'MA_KO',
    'HI_EN',
  ]
  return (
    <main
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(6,1fr)',
        gap: 12,
        padding: 12,
        background: '#e1f5f2',
      }}
    >
      {([runRuleset08, runRuleset07] as const).map((ruleset) => (
        <section key={ruleset} data-rules={ruleset} style={{ display: 'contents' }}>
          {ids.map((id) => (
            <Card041 key={id} id={id} upgrade={0} ruleset={ruleset} />
          ))}
        </section>
      ))}
    </main>
  )
}
const { s } = prepare076({ id: 'BA01', tempo08: true })
const palette = location.search === '?palette'
const entries = (palette ? [] : Object.keys(copy)).flatMap((id) =>
  (id.includes('_') ? [0] : [0, 1]).map((upgrade) => {
    const card = { id, upgrade: upgrade as 0 | 1, ruleset: runRuleset08 }
    const discount = 1
    s.cards.u0 = { ...s.cards.u0, id, upgrade: card.upgrade, discount }
    const view = handView(s, 'u0', { uid: 'u0' })
    return (
      <article
        key={id + '-' + upgrade}
        style={{
          display: 'grid',
          gap: 18,
          gridTemplateColumns: 'minmax(0,1fr)',
          width: '100%',
          height: 'max-content',
          justifyItems: 'center',
        }}
      >
        <Card041 {...card} />
        <div className="hand-print08">
          <Card041 {...card} size="hand" live={view} />
        </div>
      </article>
    )
  }),
)
createRoot(document.getElementById('root')!).render(
  <>
    <style>{`
 body{margin:0;overflow:auto!important;height:auto!important}
 body #root{overflow:visible;height:auto}
 .proof08{display:grid;padding:12px;gap:20px;grid-template-columns:repeat(auto-fill,minmax(min(260px,100%),1fr));width:100%;background:#dcefe5;}
 .hand-print08{width:167px;--cw:140px}
 @media(max-height:540px) and (orientation:landscape){.hand-print08{width:276px;--cw:118px}}
 `}</style>
    {palette ? <Palette /> : <div className="proof08">{entries}</div>}
  </>,
)
