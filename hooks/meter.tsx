// One counter of the main box's 2x2 grid: an icon, a bar that takes the cell's free width, and its text.
// It ticks on the surface's own clock, so the reset countdowns and the cache's time left move every
// second without the pane redrawing. Self-contained: a surface module imports nothing of the mod's.
// hooks/core.ts `meterModel` is the same arithmetic, used where this module cannot run.
import type { ClientModule } from 'claude-code'

export type MeterProps = {
  icon: string
  /** Cells the whole counter takes. */
  width: number
  /** Static fill, 0-100; ignored with `drain`. */
  pct: number
  /** Text after the bar: `45%`, `12% 14:30`. With `drain`, replaced by the time left. */
  text: string
  /** Text dropped first when the cell is short: `90k/200k`. With `until`, the countdown in brackets. */
  extra: string
  /** A countdown to this time (ms since the epoch) shown as `extra`. */
  until: number | null
  /** A cache that expires `ttlMs` after `at`: the bar fills as time passes, the text is the time left. */
  drain: { at: number; ttlMs: number } | null
  /** Shown with `drain` once the time is up, or before any response. */
  idle: string
  now: number
  colors: { ok: string; mid: string; high: string; faint: string }
}

type Ref = { base: number; ticks: number; lastNow: number; isLive: boolean }
type State = { ref: Ref }

/** Emoji a terminal draws two cells wide: ⌚⌛, ⏩-⏳, and the pictographs from U+1F300. */
const isWide = (cp: number) => cp >= 0x1f300 || cp === 0x231a || cp === 0x231b || (cp >= 0x23e9 && cp <= 0x23f3)

const pad = (n: number) => String(n).padStart(2, '0')

const countdown = (ms: number) => {
  const t = Math.max(0, Math.ceil(ms / 1000))
  const d = Math.floor(t / 86_400)
  const h = Math.floor((t % 86_400) / 3600)
  const m = Math.floor((t % 3600) / 60)
  const s = t % 60
  if (d > 0) return `${d}g ${h}:${pad(m)}:${pad(s)}`
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

const model = (p: MeterProps, now: number) => {
  let pct = p.pct
  let text = p.text
  let extra = p.extra
  if (p.drain) {
    const left = p.drain.at + p.drain.ttlMs - now
    pct = left > 0 ? 100 - (left / p.drain.ttlMs) * 100 : 100
    text = left > 0 ? countdown(left) : p.idle
  }
  if (p.until !== null) extra = p.until > now ? `(${countdown(p.until - now)})` : ''
  // One cell a character, two for an emoji such as 🧠.
  const len = (s: string) => [...s].reduce((n, ch) => n + (isWide(ch.codePointAt(0) ?? 0) ? 2 : 1), 0)
  const fixed = len(p.icon) + 2 + len(text)
  const withExtra = extra ? fixed + 1 + len(extra) : fixed
  const shown = extra && p.width - withExtra >= 4 ? `${text} ${extra}` : text
  const bar = Math.max(2, p.width - (len(p.icon) + 2 + len(shown)))
  const full = Math.max(0, Math.min(bar, Math.round((Math.max(0, Math.min(100, pct)) / 100) * bar)))
  const color = pct >= 80 ? p.colors.high : pct >= 50 ? p.colors.mid : p.colors.ok
  return { on: '▰'.repeat(full), off: '▱'.repeat(bar - full), text: shown, color }
}

const Meter: ClientModule<MeterProps, State> = (props, surface) => {
  const { Text } = surface.elements
  const ref = surface.state?.ref ?? { base: props.now, ticks: 0, lastNow: -1, isLive: false }
  // Only a countdown or a draining cache moves between redraws.
  ref.isLive = props.until !== null || props.drain !== null
  if (props.now !== ref.lastNow) {
    ref.lastNow = props.now
    ref.base = props.now
    ref.ticks = 0
  }
  if (surface.state === undefined) {
    surface.setState({ ref })
    surface.every(1000, () => {
      if (!ref.isLive) return
      ref.ticks += 1
      surface.setState({ ref })
    })
  }
  const m = model(props, ref.base + ref.ticks * 1000)
  // Side by side rather than nested: a graphical surface wraps nested pieces and collapses their spaces.
  const { Box } = surface.elements
  return (
    <Box columnGap={1} overflow="hidden">
      <Text color={m.color}>{props.icon}</Text>
      <Box flexShrink={0}>
        <Text color={m.color}>{m.on}</Text>
        <Text color={props.colors.faint}>{m.off}</Text>
      </Box>
      <Text wrap="truncate">{m.text}</Text>
    </Box>
  )
}

export default Meter
