import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

import type { Cat, Mood } from '../types'

const mood = atom({ plugin: 'tuxedo-cat', key: 'mood' } as const, 'idle' as Mood)
const frame = atom({ plugin: 'tuxedo-cat', key: 'frame' } as const, 0)
const tool = atom({ plugin: 'tuxedo-cat', key: 'tool' } as const, '')
const cat = atom({ plugin: 'tuxedo-cat', key: 'cat' } as const, {
  name: 'Domino',
  pets: 0,
  treats: 0,
})
const isHidden = atom({ plugin: 'tuxedo-cat', key: 'isHidden' } as const, false)

const NAP_AFTER_MS = 2 * 60 * 1000
const TICK_MS = 1500

const FUR = '#383838'
const BIB = '#f2f2f2'
const EYE = '#b5d33d'
const NOSE = '#d9567a'

const IDLE_LINES = [
  'is loafing by the prompt',
  'is watching you type',
  'is kneading the scrollback',
  'is grooming a white paw',
  'is staring at nothing',
]

type Glyph = { text: string; bg?: string; fg?: string }

const eyes = (m: Mood, f: number): [string, string] => {
  if (m === 'sleep') return ['-', '-']
  if (m === 'happy') return ['^', '^']
  if (m === 'eat') return ['>', '<']
  if (m === 'watch') return f % 2 ? ['<', '<'] : ['>', '>']
  if (f % 5 === 4) return ['-', '-']

  return ['o', 'o']
}

const extra = (m: Mood, f: number) => {
  if (m === 'sleep') return f % 2 ? ' zZ' : ' Zz'
  if (m === 'happy') return ' ♥'

  return f % 2 ? ' ~' : ' -'
}

const sprite = (m: Mood, f: number): Glyph[] => {
  const [left, right] = eyes(m, f)

  return [
    { text: '=' },
    { text: ' ' + left, bg: FUR, fg: EYE },
    { text: 'w', bg: BIB, fg: NOSE },
    { text: right + ' ', bg: FUR, fg: EYE },
    { text: '=' },
    { text: extra(m, f) },
  ]
}

const caption = (m: Mood, f: number, c: Cat, toolName: string) => {
  if (m === 'sleep') return `${c.name} is napping.`
  if (m === 'watch') return `${c.name} is watching ${toolName || 'the tools'} very closely`
  if (m === 'happy') return `${c.name}: purrrr ♥  (pets: ${c.pets})`
  if (m === 'eat') return `${c.name}: crunch crunch  (treats: ${c.treats})`

  return `${c.name} ${IDLE_LINES[Math.floor(f / 6) % IDLE_LINES.length]}`
}

let nap: Timer | undefined
let settle: Timer | undefined

async function setMood($: EngineInterface, next: Mood) {
  await update($, mood, () => next)
}

function wake($: EngineInterface) {
  nap?.cancel()
  nap = $.clock.after(NAP_AFTER_MS, () => void setMood($, 'sleep'))
}

async function treat($: EngineInterface, kind: 'happy' | 'eat') {
  const saved = await update($, cat, c =>
    kind === 'happy' ? { ...c, pets: c.pets + 1 } : { ...c, treats: c.treats + 1 },
  )
  await $.store.set('cat', saved)
  await setMood($, kind)
  wake($)
  settle?.cancel()
  settle = $.clock.after(4000, () => void setMood($, 'idle'))
}

async function perkUp($: EngineInterface) {
  if ((await read($, mood)) === 'sleep') await setMood($, 'idle')
  wake($)
}

async function watch($: EngineInterface, toolName: string) {
  await update($, tool, () => toolName)
  await setMood($, 'watch')
  wake($)
}

async function tick($: EngineInterface) {
  if (!(await read($, isHidden))) await update($, frame, f => f + 1)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const saved = (await $.store.get('cat')) as Cat | undefined
    if (saved) await update($, cat, () => saved)

    await $.command.register({
      name: 'cat',
      description: 'Your tuxedo cat: /cat [pet | treat | hide | show | name <name>]',
    })

    $.clock.every(TICK_MS, () => void tick($))
    wake($)

    return next(e)
  })

  on('prompt.submit', ($, e, next) => {
    void perkUp($).catch(() => {})

    return next(e)
  })

  on('tool.call', ($, e, next) => {
    void watch($, e.tool).catch(() => {})

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if ((await read($, mood)) === 'watch') await setMood($, 'idle')
    wake($)

    return next(e)
  })

  on('command.run', { command: 'cat' }, async ($, e) => {
    const [verb = '', ...rest] = e.args.trim().split(/\s+/)
    const c = await read($, cat)

    if (verb === 'name') {
      const name = rest.join(' ').trim()
      if (!name) return { text: `Your cat is called ${c.name}.` }
      const renamed = { ...c, name }
      await update($, cat, () => renamed)
      await $.store.set('cat', renamed)

      return { text: `Your tuxedo cat is now called ${name}.` }
    }
    if (verb === 'hide') {
      await update($, isHidden, () => true)

      return { text: `${c.name} wandered off. /cat show brings them back.` }
    }
    if (verb === 'show' || (verb === '' && (await read($, isHidden)))) {
      await update($, isHidden, () => false)

      return { text: `${c.name} is back.` }
    }
    if (verb === 'treat') {
      await treat($, 'eat')

      return { text: `${c.name} enjoyed the treat.` }
    }
    await treat($, 'happy')

    return { text: `You pet ${c.name}. Purr.` }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || (await read($, isHidden))) return next(e)

    const { Box, Button, Text } = $.ui.resolve(e)
    const m = await read($, mood)
    const f = await read($, frame)
    const c = await read($, cat)
    const toolName = await read($, tool)

    return (
      <Box flexDirection="row" gap={1}>
        <Text>
          {sprite(m, f).map(g => (
            <Text backgroundColor={g.bg} color={g.fg ?? 'subtle'}>
              {g.text}
            </Text>
          ))}
        </Text>
        <Box flexShrink={1}>
          <Text dimColor wrap="truncate">
            {caption(m, f, c, toolName)}
          </Text>
        </Box>
        <Button key="pet" label="Pet" hotkey="p" onPress={() => treat($, 'happy')} />
        <Button key="treat" label="Treat" hotkey="t" onPress={() => treat($, 'eat')} />
        <Button key="hide" label="Hide" hotkey="h" onPress={() => update($, isHidden, () => true)} />
      </Box>
    )
  })
}
