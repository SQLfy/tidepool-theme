import type { EngineInterface, Register, ThemeSetArgs, ThemeMessageRule } from 'claude-code'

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

// Slow layered waves, light or dark to match the mode.
const SCENE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<style>
.bg{fill:#cde6e1}.w1{fill:#8fcac1}.w2{fill:#55ada2}.w3{fill:#2a867c}
@media (prefers-color-scheme: dark){.bg{fill:#0b1a1d}.w1{fill:#12353a}.w2{fill:#175058}.w3{fill:#1c6a72}}
.d1{animation:drift 12s ease-in-out infinite alternate}
.d2{animation:drift 16s ease-in-out infinite alternate-reverse}
.d3{animation:drift 22s ease-in-out infinite alternate}
@keyframes drift{from{transform:translateX(0)}to{transform:translateX(-200px)}}
</style>
<rect class="bg" width="1600" height="1000"/>
<path class="w1 d1" d="M-200 600 Q 0 530 200 600 T 600 600 T 1000 600 T 1400 600 T 1800 600 T 2000 600 V1000 H-200Z"/>
<path class="w2 d2" d="M-200 730 Q 50 665 300 730 T 800 730 T 1300 730 T 1800 730 T 2100 730 V1000 H-200Z"/>
<path class="w3 d3" d="M-200 860 Q 100 805 400 860 T 1000 860 T 1600 860 T 2200 860 V1000 H-200Z"/>
</svg>`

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

    if (said.includes('not drawn')) {
      $.ui.status(said)
    }

    return next(e)
  })

  on('command.run', { command: 'tidepool' }, async $ => ({ text: await apply($) }))

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)

    return <Svg source={SCENE} alt="Slow waves drifting across shallow water" />
  })
}
