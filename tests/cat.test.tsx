import type { On } from 'claude-code'
import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'tuxedo-cat',
  component: 'AbovePrompt',
  surface: 'terminal',
  props: {
    hasSurvey: false,
    isWorking: false,
    maxRows: 20,
    bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

function engine(on: On) {
  on('command.register', () => ({ value: { command: 'cat' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  // A timer fires when its event resolves, so these never do.
  on('clock.after', () => new Promise(() => {}))
  on('clock.every', () => new Promise(() => {}))
}

test('the cat watches a running tool, then purrs when petted', async ($, on) => {
  engine(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const ui = await $.ui.mount(BAND)
  expect((await ui.find({ type: 'Text', text: /Domino is/ }))?.text).toMatch(/Domino is/)

  await $.tool.call({ tool: 'Bash', command: 'ls' })
  expect((await ui.find({ type: 'Text', text: /watching Bash/ }))?.text).toMatch(/very closely/)

  await ui.press({ key: 'pet' })
  expect((await ui.find({ type: 'Text', text: /purrrr/ }))?.text).toMatch(/pets: 1/)
  await ui.unmount()
})

test('hiding the cat hands the band back to the engine', async ($, on) => {
  engine(on)
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'hide' })
  expect((await ui.find({ type: 'Text', text: /engine/ }))?.text).toBe('engine')
  await ui.unmount()
})
