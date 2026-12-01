export type Mood = 'sleep' | 'idle' | 'watch' | 'happy' | 'eat'

export type Cat = { name: string; pets: number; treats: number }

declare module 'claude-code' {
  interface PluginState {
    'tuxedo-cat': {
      mood: Mood
      frame: number
      tool: string
      cat: Cat
      isHidden: boolean
    }
  }
}
