import { mintURL } from './mintCassette/integration/assets'
import { MintIcon } from './mintCassette/MintIcon'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { encounters, labConfig, type BattleConfig, type DeckId, type EncounterId } from '../core'
import { visitorGroups } from '../content/visitors'
import { readChallenge } from '../app/challenge'
import { Actor } from '../presentation'
import { deckNames, encounterNames, DeckList, Patterns, label, Icon, Modal } from './common'
const labs = {
  WALL: ['방어 전환', '아치 구조 → 수동태. 방어 34를 지킬까, 쏠까?'],
  THRESHOLD: ['체력의 경계', '체력 1 차이가 바꾸는 강 스파이크'],
  PARTS: ['부품과 투석기', '남은 체력 18, 부품은 몇 개면 될까?'],
}
const decks = {
  EN: '방어를 쌓고 공격으로 전환합니다.',
  TE: '부품을 모아 공격의 위력을 조절합니다.',
  SC: '체력을 지불하고 열을 관리합니다.',
  PE: '기세를 쌓거나 낮은 체력에서 역전합니다.',
  BRIDGE: '기술의 방어를 영어로 증폭합니다.',
  LIMIT: '과학의 체력 비용으로 체육의 역전을 노립니다.',
}
export function Lobby({
  children,
  ascent,
  gear,
  start,
}: {
  ascent: ReactNode
  children: ReactNode
  gear: ReactNode
  start: (config: BattleConfig) => void
}) {
  const [invite] = useState(() => readChallenge(window.location.search))
  const bench = useRef<HTMLElement>(null)
  const banner = useRef<HTMLElement>(null)
  useEffect(() => {
    if (invite) bench.current?.scrollIntoView({ block: 'start' })
  }, [invite])
  const [deck, setDeck] = useState<DeckId>(invite?.deck ?? 'EN')
  const [encounter, setEnemy] = useState<EncounterId>(invite?.encounter ?? 'BOOK')
  const [seed, setSeed] = useState(String(invite?.seed ?? 20261226))
  const [lab, setLab] = useState(!!invite?.lab)
  const [hp, setHp] = useState(invite?.hp ?? 45)
  const [info, show] = useState<'deck' | 'enemy'>()
  const invitedLab = invite?.lab === 'THRESHOLD' && hp !== invite.hp ? undefined : invite?.lab
  const invitedBattle =
    invite &&
    !invite.lab &&
    deck === invite.deck &&
    encounter === invite.encounter &&
    seed === String(invite.seed)
  const valid = /^\d+$/.test(seed) && Number(seed) <= 4294967295
  return (
    <>
      <main className="mint-home">
        <section className="mint-entry" ref={banner} data-mint-zone="0">
          <img className="mint-title-art" src={mintURL('rooms/title.png')} alt="" fetchPriority="high" />
          <header className="lobby-tools">
            <span>{label}</span>
            {gear}
          </header>
          <div className="entry-copy">
            <div className="signature">
              <MintIcon name="Preview.tape" size={24} /> DAESONG ASCENT
            </div>
            <h1>대송등반</h1>
            <p>100층의 전설</p>
            {ascent}
            <button
              className="lab-open"
              data-testid="open-lab"
              onClick={() => {
                bench.current?.scrollIntoView()
                bench.current?.focus({ preventScroll: true })
              }}
            >
              <Icon name="flask" size={18} /> 전투 연습실 <span aria-hidden="true">↓</span>
            </button>
          </div>
        </section>
        <section ref={bench} tabIndex={-1} className="mint-lab" aria-label="전투 연습실">
          <div className="bench-side">
            <button
              className="lab-close"
              data-mint-button="standard"
              onClick={() => {
                banner.current?.scrollIntoView()
                banner.current?.querySelector('button')?.focus({ preventScroll: true })
              }}
            >
              <Icon name="left" />
              시작 화면
            </button>
            <h2>전투 연습실</h2>
            <div className="cast">
              <div>
                <Actor id="hero" kind="student" />
              </div>
              <span className="duel">VS</span>
              <div className={encounters[encounter].length === 2 ? 'pair' : ''}>
                {encounters[encounter].map((kind) => (
                  <Actor key={kind} id={'preview-' + kind} kind={kind} />
                ))}
              </div>
            </div>
          </div>
          <div className="bookshelf">
            <section className="book" data-mint-panel="">
              <div className="tabs">
                <button aria-pressed={!lab} onClick={() => setLab(false)}>
                  <Icon name="blades" />
                  자유 전투 · 이전 규칙
                </button>
                <button data-testid="experiments" aria-pressed={lab} onClick={() => setLab(true)}>
                  <Icon name="flask" />
                  상황별 연습
                </button>
              </div>
              <div className="sheet">
                {children}
                {lab ? (
                  <div className="labs">
                    {(Object.keys(labs) as Array<keyof typeof labs>).map((id, i) => (
                      <div className="lab" key={id}>
                        <button
                          className={id === invitedLab ? 'invited' : undefined}
                          data-testid={id}
                          onClick={() => start(labConfig(id, hp))}
                        >
                          <b>0{i + 1}</b>
                          <span>
                            <strong>
                              {id === invitedLab && '도전 · '}
                              {labs[id][0]}
                            </strong>
                            <small>{labs[id][1]}</small>
                          </span>
                          <Icon name="right" />
                        </button>
                        {id === 'THRESHOLD' && (
                          <div className="row">
                            <b>시작 체력</b>
                            {[45, 46].map((n) => (
                              <button
                                data-testid={'hp' + n}
                                key={n}
                                aria-pressed={n === hp}
                                onClick={() => setHp(n)}
                              >
                                {n}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (valid) start({ deck, encounter, seed: Number(seed) })
                    }}
                  >
                    <div className="formlabel">
                      <label htmlFor="deck">
                        <Icon name="cards" />
                        연습 덱
                      </label>
                      <button type="button" onClick={() => show('deck')}>
                        구성 보기 <Icon name="right" size={14} />
                      </button>
                    </div>
                    <select id="deck" value={deck} onChange={(e) => setDeck(e.target.value as DeckId)}>
                      {Object.entries(deckNames).map(([id, name]) => (
                        <option value={id} key={id}>
                          {name} 덱
                        </option>
                      ))}
                    </select>
                    <small>{decks[deck]}</small>
                    <div className="formlabel">
                      <label htmlFor="enemy">
                        <Icon name="target" />적 편성
                      </label>
                      <button type="button" onClick={() => show('enemy')}>
                        패턴 보기 <Icon name="right" size={14} />
                      </button>
                    </div>
                    <select
                      id="enemy"
                      value={encounter}
                      onChange={(e) => setEnemy(e.target.value as EncounterId)}
                    >
                      {(
                        [
                          ['기본 수업', ['BOOK', 'RUSH', 'NOISE', 'BROADCAST']],
                          ['정규 수업', ['M02', 'M05', 'M07', 'GRADING']],
                          ['방과 후 · 교실', visitorGroups.classroom],
                          ['방과 후 · 교내', visitorGroups.campus],
                          ['방과 후 · 교외 정예', visitorGroups.street],
                        ] as const
                      ).map(([label, group]) => (
                        <optgroup key={label} label={label}>
                          {group.map((id) => (
                            <option value={id} key={id}>
                              {encounterNames[id]}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                    <div className="seed">
                      <label htmlFor="seed">시드</label>
                      <input
                        id="seed"
                        value={seed}
                        autoComplete="off"
                        inputMode="numeric"
                        aria-invalid={!valid}
                        onChange={(e) => setSeed(e.target.value)}
                      />
                      <button
                        type="button"
                        aria-label="무작위 시드"
                        className="square"
                        onClick={() => setSeed(String(crypto.getRandomValues(new Uint32Array(1))[0]))}
                      >
                        <Icon name="dice" />
                      </button>
                    </div>
                    {!valid && (
                      <p role="alert" className="bad">
                        시드는 0~4294967295 사이의 정수를 입력하세요.
                      </p>
                    )}
                    <button
                      disabled={!valid}
                      data-testid="start"
                      className="primary start"
                      data-mint-button="primary"
                    >
                      {invitedBattle ? '도전 시작' : '전투 시작'}
                      <Icon name="next" size={26} />
                    </button>
                  </form>
                )}
              </div>
            </section>
          </div>
        </section>
      </main>
      {info && (
        <Modal
          title={info === 'deck' ? deckNames[deck] + ' 덱 · 11장' : encounterNames[encounter]}
          close={() => show(undefined)}
        >
          {info === 'deck' ? <DeckList deck={deck} /> : <Patterns encounter={encounter} />}
        </Modal>
      )}
    </>
  )
}
