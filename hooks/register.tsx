import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit, ThemeSetArgs, ThemeMessageRule } from 'claude-code'

import type { Sea } from '../types'

import { makeColors } from './make-colors.js'

// Tidepool: sea glass and shallow water by day, deep water by night.
const { theme, problems } = makeColors({
  label: 'Tidepool',
  roles: { accent: '#1f7a7a', danger: '#b8433a', success: '#3f8a4f', warning: '#b07a1e', pro: '#5b5fa8' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#cde6e1',
        'surface-1': '#dcefeb',
        'surface-2': '#eaf6f3',
        'text-primary': '#14302f',
        'text-secondary': '#2f4d4b',
        'text-muted': '#4a6563',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0b1a1d',
        'surface-1': '#102326',
        'surface-2': '#152b2f',
        'surface-3': '#1a3237',
        'text-primary': '#e3f1ee',
        'text-secondary': '#b9d1cd',
        'text-muted': '#93afab',
      },
    },
  },
})

// The Douglas sea scale: 0 to 9, each with its name and wave height.
const DOUGLAS = [
  ['Calm (glassy)', '0 m'],
  ['Calm (rippled)', '0-0.1 m'],
  ['Smooth', '0.1-0.5 m'],
  ['Slight', '0.5-1.25 m'],
  ['Moderate', '1.25-2.5 m'],
  ['Rough', '2.5-4 m'],
  ['Very rough', '4-6 m'],
  ['High', '6-9 m'],
  ['Very high', '9-14 m'],
  ['Phenomenal', 'over 14 m'],
] as const

// 0-9.9% used is state 0, 10-19.9% state 1, ... 90% and up state 9.
function seaStateOf(percent: number): number {
  return Math.max(0, Math.min(9, Math.floor(percent / 10)))
}

// The window the gauge follows: the 5-hour one, else the weekly, else any.
function pickLimit(limits: readonly SessionRateLimit[]): Sea | null {
  const one =
    limits.find(l => l.kind === 'five_hour') ??
    limits.find(l => l.kind === 'seven_day') ??
    limits[0]

  return one === undefined ? null : { percent: one.percentUsed, kind: one.kind, resetsAt: one.resetsAt ?? null }
}

const sea = atom({ plugin: 'tidepool', key: 'sea' } as const, null)
// Counts the git commits Claude has made this session; each one sweeps the light once.
const sweeps = atom({ plugin: 'tidepool', key: 'sweeps' } as const, 0)

// Adds one sweep to a scene: a beam from the lamp that swings across the
// horizon, and a glow that travels along it. Each count gets its own keyframes,
// so every commit plays once from the start, and the markup changes to show it.
function withSweep(svg: string, n: number): string {
  const css = `@keyframes bm${n}{0%{transform:rotate(0deg);opacity:0}15%{opacity:.55}85%{opacity:.55}100%{transform:rotate(-150deg);opacity:0}}
@keyframes hz${n}{0%{transform:translateX(0);opacity:0}15%{opacity:.9}85%{opacity:.9}100%{transform:translateX(1400px);opacity:0}}
.beam{fill:url(#sweepg);transform-box:view-box;transform-origin:190px 493px;opacity:0;animation:bm${n} 8s ease-in-out 1 both}
.hzg{animation:hz${n} 8s linear 1 both;opacity:0}`
  const parts = `<defs><linearGradient id="sweepg" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff3c4" stop-opacity="0.9"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></linearGradient><radialGradient id="hzgl"><stop offset="0" stop-color="#fff6d6" stop-opacity="1"/><stop offset="1" stop-color="#fff6d6" stop-opacity="0"/></radialGradient></defs>
<path class="beam" d="M190 493 L-300 380 L-300 560 Z"/>
<ellipse class="hzg" cx="200" cy="592" rx="120" ry="12" fill="url(#hzgl)"/>
<style>${css}</style>
`
  return svg.replace('</svg>', `${parts}</svg>`)
}
const model = atom({ plugin: 'tidepool', key: 'model' } as const, '')

// One rolling wave line from x -200 to past 2200: crests `a` high, `w` apart.
function wave(y: number, w: number, a: number): string {
  let d = `M-200 ${y} Q ${-200 + w / 4} ${y - 2 * a} ${-200 + w / 2} ${y}`
  for (let x = -200 + w; x <= 2400; x += w / 2) {
    d += ` T ${x} ${y}`
  }

  return `${d} V1000 H-200Z`
}

// A small lighthouse on a rocky point far off to the left: a white conical
// tower wrapped in black spiral stripes, a black lantern, and a keeper's
// house with a red roof.
const LIGHTHOUSE = `<g class="far">
<path class="rock" d="M60 612 L95 596 L130 590 L160 584 L200 586 L232 580 L262 588 L290 596 L320 606 L340 618 Z"/>
<rect class="wall" x="212" y="566" width="34" height="20"/>
<path class="roof" d="M208 567 L229 552 L250 567 Z"/>
<rect class="wall" x="235" y="548" width="5" height="10"/>
<clipPath id="tower"><path d="M173 586 L180 506 L200 506 L207 586 Z"/></clipPath>
<path class="wall" d="M173 586 L180 506 L200 506 L207 586 Z"/>
<g class="stripe" clip-path="url(#tower)"><path d="M168 494 L212 478 L212 488 L168 504 Z"/><path d="M168 516 L212 500 L212 510 L168 526 Z"/><path d="M168 538 L212 522 L212 532 L168 548 Z"/><path d="M168 560 L212 544 L212 554 L168 570 Z"/><path d="M168 582 L212 566 L212 576 L168 592 Z"/><path d="M168 604 L212 588 L212 598 L168 614 Z"/></g>
<rect class="trim" x="174" y="502" width="32" height="4"/>
<rect class="lamp" x="181" y="485" width="18" height="17"/>
<rect class="glow" x="183" y="487" width="14" height="13"/>
<path class="trim" d="M179 485 L190 473 L201 485 Z"/>
<rect class="trim" x="189" y="469" width="2" height="5"/>
</g>`

// How bright the lamp burns for the session's model: Haiku 0 (the base
// glow), Sonnet 1, Opus 2, Fable 3. A model it doesn't know burns at Haiku's.
function lampTier(model: string): number {
  const m = model.toLowerCase()
  if (m.includes('fable')) return 3
  if (m.includes('opus')) return 2
  if (m.includes('sonnet')) return 1
  return 0
}

// For each tier: the glow's color, its light-mode opacity, and the halo's
// radius and its opacity in light and dark mode.
const LAMP = [
  { color: '#e9d48a', dark: '#ffd97a', light: 0.5, r: 0, haloLight: 0, haloDark: 0 },
  { color: '#f2dc8c', dark: '#ffe08f', light: 0.7, r: 16, haloLight: 0.35, haloDark: 0.5 },
  { color: '#f8e7a6', dark: '#ffeab0', light: 0.85, r: 26, haloLight: 0.55, haloDark: 0.75 },
  { color: '#fff6d6', dark: '#fff8e0', light: 1, r: 38, haloLight: 0.8, haloDark: 1 },
] as const

// Built once per sea state and lamp tier, and kept.
const scenes = new Map<string, string>()

function sceneFor(state: number, tier: number): string {
  const key = `${state}-${tier}`
  const kept = scenes.get(key)
  if (kept !== undefined) {
    return kept
  }
  const lamp = LAMP[tier] ?? LAMP[0]
  const halo =
    lamp.r > 0
      ? `<radialGradient id="beam"><stop offset="0" stop-color="${lamp.color}"/><stop offset="1" stop-color="${lamp.color}" stop-opacity="0"/></radialGradient>
<circle class="halo" cx="190" cy="493" r="${lamp.r}" fill="url(#beam)"/>`
      : ''
  const a = 3 + state * 8
  const pace = 1 - state * 0.07
  const foam = state >= 5 ? (state - 4) * 0.15 : 0
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMinYMid slice">
<style>
.bg{fill:#cde6e1}.w1{fill:#8fcac1}.w2{fill:#55ada2}.w3{fill:#2a867c}
.rock{fill:#8c9a96}.wall{fill:#f4f7f6}.roof{fill:#a8483c}.trim{fill:#2b3433}.lamp{fill:#2b3433}.stripe{fill:#1a1d1d}.glow{fill:${lamp.color};opacity:${lamp.light}}.halo{opacity:${lamp.haloLight}}
.far{opacity:.8}
${foam > 0 ? `.w1,.w2,.w3{stroke:#ffffff;stroke-opacity:${foam};stroke-width:3}` : ''}
@media (prefers-color-scheme: dark){
.bg{fill:#0b1a1d}.w1{fill:#12353a}.w2{fill:#175058}.w3{fill:#1c6a72}
.rock{fill:#1c2b2d}.wall{fill:#9fb0ad}.roof{fill:#6e3a33}.trim{fill:#0e1516}.lamp{fill:#2a2a1e}.stripe{fill:#060909}
.glow,.halo{animation:lamp 8s ease-in-out infinite}.glow{fill:${lamp.dark}}.halo{opacity:${lamp.haloDark}}
.far{opacity:.7}
}
@keyframes lamp{0%,100%{opacity:.55}50%{opacity:1}}
.d1{animation:drift ${(12 * pace).toFixed(1)}s ease-in-out infinite alternate}
.d2{animation:drift ${(16 * pace).toFixed(1)}s ease-in-out infinite alternate-reverse}
.d3{animation:drift ${(22 * pace).toFixed(1)}s ease-in-out infinite alternate}
@keyframes drift{from{transform:translateX(0)}to{transform:translateX(-200px)}}
</style>
<rect class="bg" width="1600" height="1000"/>
${LIGHTHOUSE}
${halo}
<path class="w1 d1" d="${wave(604, 400, Math.min(a * 0.5, 22))}"/>
<path class="w2 d2" d="${wave(730, 500, a * 0.8)}"/>
<path class="w3 d3" d="${wave(860, 600, a)}"/>
</svg>`
  scenes.set(key, svg)

  return svg
}

const bubble: ThemeMessageRule = { radius: 18, padding: 14 }

const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: 'tide', glass: { blur: 8, opacity: 0.3 } },
  style: {
    UserMessage: { ...bubble, backgroundColor: '#1f7a7a', color: '#ffffff' },
    AssistantMessage: { ...bubble, backgroundColor: 'surface-2' },
    ToolUse: { radius: 10, paddingX: 8 },
  },
}


// Sets the look and says in words what happened.
async function apply($: EngineInterface): Promise<string> {
  try {
    const set = await $.theme.set(LOOK)

    return set.isDrawn ? 'Tidepool theme applied.' : `Tidepool set, but not drawn: ${set.reason}`
  } catch (error) {
    $.ui.log(String(error))
    const { style: _style, ...plain } = LOOK
    const set = await $.theme.set(plain)

    return set.isDrawn
      ? 'Tidepool applied without message styles.'
      : `Tidepool set, but not drawn: ${set.reason}`
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    await $.command.register({ name: 'tidepool', description: 'Reapply the Tidepool theme' })
    const said = await apply($)
    const current = await $.session.model()
    await update($, model, () => current)
    const usage = await $.session.usage()
    await update($, sea, () => pickLimit(usage.rateLimits))

    if (said.includes('not drawn')) {
      $.ui.status(said)
    }

    return next(e)
  })

  on('command.run', { command: 'tidepool' }, async $ => {
    const count = await read($, sweeps)
    const said = await apply($)

    return { text: `${said} Lighthouse sweeps this session: ${count}.` }
  })

  // The model can change between turns, so read it as each turn starts.
  on('turn.start', async ($, e, next) => {
    const now = await $.session.model()
    await update($, model, () => now)

    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    if (e.changed.includes('rateLimits')) {
      await update($, sea, () => pickLimit(e.rateLimits))
    }

    return next(e)
  })

  // Each git commit Claude makes sweeps the light across the horizon once.
  // It listens to every tool call, since a commit can come through any shell tool.
  on('tool.call', async ($, e, next) => {
    const ran = await next(e)
    const raw: unknown = (e as { command?: unknown }).command
    const command = typeof raw === 'string' ? raw : ''
    const isCommit = /\bgit\b[^\n]*\bcommit\b/.test(command)
    const failed = 'deny' in ran && ran.deny !== undefined


    if (!failed && isCommit) {
      await update($, sweeps, n => n + 1)
    }

    return ran
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)
    const now = await read($, sea)
    const state = now === null ? 0 : seaStateOf(now.percent)
    const [name] = DOUGLAS[state] ?? DOUGLAS[0]
    const tier = lampTier(await read($, model))

    const count = await read($, sweeps)
    const scene = count === 0 ? sceneFor(state, tier) : withSweep(sceneFor(state, tier), count)

    return (
      <Svg
        source={scene}
        alt={`Waves at sea state ${state}, ${name}, with a distant lighthouse on the left`}
      />
    )
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const now = await read($, sea)
    if (e.props.hasSurvey || now === null) {
      return next(e)
    }
    const state = seaStateOf(now.percent)
    const [name, height] = DOUGLAS[state] ?? DOUGLAS[0]
    const window = now.kind === 'five_hour' ? '5-hour' : now.kind === 'seven_day' ? 'weekly' : now.kind
    const { Text } = $.ui.resolve(e)

    return (
      <Text dimColor>
        Sea state {state} · {name} ({height}) · {Math.round(now.percent)}% of your {window} limit used
      </Text>
    )
  })
}
