import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'power-level-live'

const { theme, problems } = makeColors({
  label: 'Power Level Live',
  only: 'dark',
  roles: { accent: '#ffa62b', danger: '#ff6b6b', success: '#6fd8a0', warning: '#ffd76a', pro: '#b995ff' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0f0812',
        'surface-1': '#160c1a',
        'surface-2': '#1d1123',
        'surface-3': '#25172c',
        'text-primary': '#fbf2ec',
        'text-secondary': '#dfcdd0',
        'text-muted': '#a99aa6',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#0e0714', opacity: 0.4 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.7, layers: [{ wave: 'pink', drone: true, gain: 0.16, filter: { type: 'bandpass', hz: 260, to: 700 }, tremolo: { hz: 0.07, depth: 0.6 } }, { wave: 'sine', drone: true, notes: ['D2'], gain: 0.05, tremolo: { hz: 0.05, depth: 0.5 } }, { wave: 'sine', notes: ['A4', 'D5', 'E5', 'A5'], scatter: 0.03, attack: 0.01, release: 2.2, gain: 0.03 }] }, cues: { click: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D4', 'A4', 'D5'], glide: 7, attack: 0.02, release: 0.5, gain: 0.17 }, { wave: 'pink', attack: 0.01, release: 0.3, gain: 0.07, filter: { type: 'bandpass', hz: 600, to: 2400 } }] }, send: { reverb: 0.5, layers: [{ wave: 'triangle', notes: ['D5', 'A5'], step: 0.07, attack: 0.004, release: 0.35, gain: 0.13 }] }, done: { reverb: 0.7, layers: [{ wave: 'triangle', notes: ['D4', 'F#4', 'A4', 'D5'], step: 0.1, attack: 0.004, release: 1.5, gain: 0.12 }] }, ask: { reverb: 0.6, layers: [{ wave: 'sine', notes: ['A5', 'F#5'], step: 0.18, attack: 0.004, release: 0.8, gain: 0.14 }] }, error: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['D3'], glide: -5, attack: 0.01, release: 0.5, gain: 0.26 }] } } }
// Set once a Claude Code from before theme sound has refused it.
let isSoundRefused = false

// The theme stands for the session; re-send it when a client attaches so one that joined late gets it.
async function applyLook($: EngineInterface): Promise<void> {
  let set: Awaited<ReturnType<EngineInterface['theme']['set']>> | undefined
  if (!isSoundRefused) {
    try {
      set = await $.theme.set({ ...LOOK, sound: SOUND } as ThemeSetArgs)
    } catch {
      isSoundRefused = true
    }
  }
  set ??= await $.theme.set(LOOK)

  $.ui.status(set.isDrawn ? undefined : set.reason)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    await applyLook($)

    return next(e)
  })

  on('session.attach', async ($, e, next) => {
    const result = await next(e)

    await applyLook($)

    return result
  })

  // Drawn once, as a plain image (cheaper than isInteractive's frame); the scene's own CSS moves it.
  // Never redraw it on a timer: each redraw blanks the backdrop and slows the app.
  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.props.plugin !== $.plugin.name || e.props.scene !== SCENE_NAME) {
      return next(e)
    }
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)
    const still = <Svg source={SCENE} alt="A rocky wasteland at dusk with mesas and tall spires of rock under a streaked red and violet sky, seven orange orbs with red stars on a flat rock under a readout that says POWER LEVEL with a number well over 9000, and at the right a tall gold flame rising from a crater with lightning beside it and rocks floating around it" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string }> }

    return Shader === undefined ? still : <Shader module="./shader.ts">{still}</Shader>
  })
}
