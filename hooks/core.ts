// Pure data: defaults, reducers, formatting and layout math. Nothing here touches `$`, so every
// behaviour is testable directly (the test kit cannot raise a subagent's tool call or a
// permission check inside a call; these functions are what the hooks apply).
import type {
  AgentCard,
  Architect,
  BgTask,
  Bucket,
  Check,
  Gate,
  Layout,
  LogLine,
  Loop,
  Main,
  Moment,
  Receipt,
  Roster,
  PlanItem,
  Preview,
  SoundPrefs,
  Tally,
  ToolNote,
  Turn,
  Usage,
  View,
} from '../types'

export const SCHEMA_VERSION = 2

// ---------------------------------------------------------------- defaults

export const DEFAULT_MAIN: Main = { model: '', effort: '', mode: '', steps: 0, isRunning: false, speed: null }
export const DEFAULT_USAGE: Usage = {
  pct: null,
  tokens: null,
  window: 0,
  compactWindow: null,
  compactFor: 0,
  compactMisses: 0,
  costUsd: null,
  limits: [],
  compactions: 0,
  lastCompactAt: null,
  isCompactEstimate: false,
  isCompactHooked: false,
  hasFill: false,
  lastResponseAt: null,
  ttl: '5m',
}
export const DEFAULT_ARCHITECT: Architect = { consults: [], ids: [], seen: [], lastAdvice: '' }
const ZERO: Tally = { rule: 0, ask: 0, cleared: 0, deny: 0 }
export const DEFAULT_GATE: Gate = { recent: [], totals: { file: ZERO, shell: ZERO, other: ZERO } }
export const DEFAULT_TURN: Turn = { edits: 0, errorStreak: 0, errors: 0, isReviewing: false, startedAt: 0, costAtStart: null }
export const DEFAULT_VIEW: View = { expanded: null, gateOpen: null, layout: null, page: 'dash' }
export const DEFAULT_ROSTER: Roster = { architectTypes: [] }

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** A stored object merged over its defaults, so a value saved under an older shape still reads. */
export const normalize = <T extends object>(def: T, stored: unknown): T =>
  isObject(stored) ? ({ ...def, ...stored } as T) : def

/** A stored list, or empty when what is stored is not a list. */
export const listOf = <T>(stored: unknown): T[] => (Array.isArray(stored) ? (stored as T[]) : [])

export const normalizeGate = (stored: unknown): Gate => {
  const g = normalize(DEFAULT_GATE, stored)
  const totals = normalize(DEFAULT_GATE.totals, g.totals)
  return {
    recent: listOf<Check>(g.recent),
    totals: { file: normalize(ZERO, totals.file), shell: normalize(ZERO, totals.shell), other: normalize(ZERO, totals.other) },
  }
}

export const normalizeCard = (stored: unknown): AgentCard =>
  normalize<AgentCard>(
    {
      id: '',
      type: 'agent',
      model: '',
      description: '',
      status: 'running',
      spawnedAt: 0,
      endedAt: null,
      ctx: 0,
      sent: 0,
      out: 0,
      steps: 0,
      lastStop: null,
      tools: [],
      answer: '',
    },
    stored,
  )

export const normalizeLog = (stored: unknown): LogLine[] =>
  listOf<Record<string, unknown>>(stored).map(l => ({
    at: typeof l.at === 'number' ? l.at : 0,
    who: String(l.who ?? ''),
    text: String(l.text ?? ''),
    agentId: typeof l.agentId === 'string' ? l.agentId : null,
    kind: l.kind === 'error' || l.kind === 'consult' || l.kind === 'done' ? l.kind : 'info',
  }))

// ---------------------------------------------------------------- config

export type Panel = 'main' | 'architect' | 'gate' | 'agents' | 'tasks' | 'loops' | 'receipt' | 'previews' | 'sessions' | 'log'
const PANELS: readonly Panel[] = ['main', 'architect', 'gate', 'agents', 'tasks', 'loops', 'receipt', 'previews', 'sessions', 'log']

export type Config = {
  architect: RegExp
  architectLabel: string
  gateLabel: string
  panels: Panel[]
  motion: boolean
  moments: boolean
  matchDescriptions: boolean
  maxCards: number
  paneColumns: number
  layout: Layout
  palette: Palette
  openOnStart: boolean
  statusLine: boolean
}

const safeRegExp = (source: string, fallback: string) => {
  try {
    return new RegExp(source || fallback, 'i')
  } catch {
    return new RegExp(fallback, 'i')
  }
}

/**
 * A panels list written before the background-tasks box existed gains it after the agents (or at the end):
 * the box hides itself from the panels row, so it is never forced on anyone.
 */
const withTasks = (ps: Panel[]): Panel[] => {
  if (ps.includes('tasks')) return ps
  const at = ps.indexOf('agents')
  return at < 0 ? [...ps, 'tasks'] : [...ps.slice(0, at + 1), 'tasks', ...ps.slice(at + 1)]
}

/** The plugin's `/config` values, read leniently: anything malformed falls back to the default. */
export const parseConfig = (o: Readonly<Record<string, unknown>>): Config => {
  const str = (k: string, d: string) => (typeof o[k] === 'string' && o[k] !== '' ? (o[k] as string) : d)
  const bool = (k: string, d: boolean) => (typeof o[k] === 'boolean' ? (o[k] as boolean) : d)
  const panels = str('panels', PANELS.join(','))
    .split(',')
    .map(s => s.trim())
    .filter((p): p is Panel => (PANELS as readonly string[]).includes(p))
  const layout = str('layout', 'auto')
  const max = typeof o.maxCards === 'number' ? Math.round(o.maxCards) : 3
  const cols = typeof o.paneColumns === 'number' && Number.isFinite(o.paneColumns) ? Math.round(o.paneColumns) : 66
  return {
    architect: safeRegExp(str('architectPattern', ''), 'advisor|architect'),
    architectLabel: str('architectLabel', 'ARCHITETTO'),
    gateLabel: str('gateLabel', 'PERMESSI'),
    panels: panels.length > 0 ? withTasks([...new Set(panels)]) : [...PANELS],
    motion: str('motion', 'while-active') !== 'off',
    moments: bool('moments', true),
    matchDescriptions: bool('matchDescriptions', false),
    maxCards: Math.min(6, Math.max(1, max)),
    // The body clamps its drawing at 40 columns, so a narrower dock would only clip it.
    paneColumns: Math.max(40, cols),
    layout: layout === 'compact' || layout === 'wide' || layout === 'mini' ? layout : 'auto',
    palette: str('palette', 'theme') === 'pastel' ? 'pastel' : 'theme',
    openOnStart: bool('openOnStart', true),
    statusLine: bool('statusLine', false),
  }
}

// ---------------------------------------------------------------- palette

export type Palette = 'theme' | 'pastel'
export type Colors = Record<'main' | 'agent' | 'gate' | 'cleared' | 'arch' | 'amber' | 'warn' | 'dim' | 'faint' | 'text', string>

/**
 * `theme` names the person's own theme colours (they follow light, dark and colour-blind themes);
 * `pastel` is fixed hex tuned for dark terminals.
 */
export const PALETTES: Record<Palette, Colors> = {
  theme: {
    main: 'claude',
    agent: 'suggestion',
    gate: 'success',
    cleared: 'permission',
    arch: 'merged',
    amber: 'warning',
    warn: 'error',
    dim: 'inactive',
    faint: 'subtle',
    text: 'text',
  },
  pastel: {
    main: '#7dd3fc',
    agent: '#93c5fd',
    gate: '#86efac',
    cleared: '#5eead4',
    arch: '#c4b5fd',
    amber: '#fcd34d',
    warn: '#fca5a5',
    dim: '#6b7280',
    faint: '#3f4654',
    text: '#e5e7eb',
  },
}

/** SVG cannot name theme keys: mid-tone colours that read on light and dark backgrounds. */
export const SVG_COLORS = { running: '#3b82f6', done: '#16a34a', failed: '#dc2626', other: '#8b5cf6', label: '#6b7280' }

// ---------------------------------------------------------------- formatting

/** `claude-opus-5-5` → `Opus 5.5`; anything else is shown as given. */
/**
 * A model id as people say it, from any provider's spelling: `claude-opus-5-5[1m]` → `Opus 5.5 1M`,
 * `us.anthropic.claude-sonnet-4-5-20250929-v1:0` → `Sonnet 4.5`, `claude-3-5-haiku-20241022` →
 * `Haiku 3.5`. Anything else is shown as given, cut to 22 characters.
 */
export const prettyModel = (id: string) => {
  if (!id) return '—'
  const cap = (f: string) => f.charAt(0).toUpperCase() + f.slice(1)
  const big = /\[1m\]|-1m\b/i.test(id) ? ' 1M' : ''
  const now = /claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-\d{8})?(?![\d])/i.exec(id)
  if (now?.[1] && !/^\d/.test(now[1])) return `${cap(now[1].toLowerCase())} ${now[2]}${now[3] ? `.${now[3]}` : ''}${big}`
  const old = /claude-(\d+)(?:-(\d))?-([a-z]+)/i.exec(id)
  if (old?.[3]) return `${cap(old[3].toLowerCase())} ${old[1]}${old[2] ? `.${old[2]}` : ''}${big}`
  return shorten(id, 22)
}

/**
 * Text with its control bytes taken out (ESC, the 8-bit CSI and the rest of C0 and C1), so a tool's or an
 * agent's text can't move the cursor or restyle the pane. Tab and newline stay; a carriage return becomes a
 * newline, and a vertical tab or form feed a space.
 */
export const stripControl = (s: string) =>
  s
    .replace(/\r\n?/g, '\n')
    .replace(/[\v\f]/g, ' ')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g, '')

export const shorten = (s: string, n: number) => {
  const one = stripControl(s).replace(/\s+/g, ' ').trim()
  return n <= 0 ? '' : one.length > n ? `${one.slice(0, Math.max(0, n - 1)).trimEnd()}…` : one
}

export const kTokens = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n)

/** Tokens with one decimal from 1k up, as a lane and the agent's detail write them: `69.4k`, `1.2M`. */
export const tok1 = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.max(0, Math.round(n)))

/** Tokens as short as a card's row needs: `512`, `69k`, `1.2M`, `12M`. */
export const tokShort = (n: number) =>
  n >= 10_000_000 ? `${Math.round(n / 1_000_000)}M` : n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.max(0, Math.round(n)))

export const fmtDuration = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  return m < 60 ? `${m}m${String(s % 60).padStart(2, '0')}s` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}m`
}

/** A running clock as the live cards draw it: m:ss, or XhYY past an hour. */
export const fmtTimer = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(s / 60)
  return m < 60 ? `${m}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`
}

export const fmtClock = (ms: number) => (ms > 0 ? new Date(ms).toTimeString().slice(0, 8) : '--:--:--')

/** `1 errore`, `2 errori`: Italian plurals are not regular, so both forms are given. */
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export const fmtUsd = (n: number) => (n >= 100 ? `$${Math.round(n)}` : `$${n.toFixed(2)}`)

/**
 * How soon a request began to answer: from when it was sent to its first piece of response; null when
 * none came. No output rate: the reported tokens include thinking, which may arrive unstreamed before
 * that first piece, so tokens over the visible stream read in the thousands per second.
 */
export const stepSpeed = (sentAt: number, firstAt: number | null) => (firstAt === null ? null : { ttftMs: Math.max(0, firstAt - sentAt) })

/** `ttft 0.8s`. */
export const fmtSpeed = (s: { ttftMs: number }) => `ttft ${(s.ttftMs / 1000).toFixed(1)}s`

/** The compaction window a context breakdown reports: its `rawMaxTokens` when auto-compaction is on and that is smaller than the model's `window`; else null. */
export const compactWindowOf = (b: { rawMaxTokens: number; isAutoCompactEnabled: boolean } | null | undefined, window: number): number | null =>
  b && b.isAutoCompactEnabled && b.rawMaxTokens > 0 && b.rawMaxTokens < window ? b.rawMaxTokens : null

/**
 * What the context gauge measures: the compaction window when one is set smaller than the model's,
 * else the model's window, and the fill of it from the real `tokens` reading. No gauge (null) without one.
 */
export const contextFill = (u: Pick<Usage, 'tokens' | 'window' | 'compactWindow'>): { pct: number | null; window: number } => {
  const window = u.compactWindow !== null && u.compactWindow > 0 && u.compactWindow < u.window ? u.compactWindow : u.window
  return { window, pct: u.tokens !== null && window > 0 ? (u.tokens * 100) / window : null }
}

/** Reads of the compaction window that may miss (no session bound yet) before a model window stops asking. */
export const COMPACT_TRIES = 3

/**
 * A measurement of model window `window`: whether it reads the compaction window (not read for this
 * window yet, fewer than COMPACT_TRIES misses), and the usage with that read claimed. A new window
 * starts its misses afresh.
 */
export const claimCompactRead = (u: Usage, window: number): { usage: Usage; isClaimed: boolean } => {
  const misses = u.window === window ? u.compactMisses : 0
  const isClaimed = window > 0 && u.compactFor !== window && misses < COMPACT_TRIES
  return { usage: { ...u, compactFor: isClaimed ? window : u.compactFor, compactMisses: misses }, isClaimed }
}

/**
 * The usage after a compaction-window read for model window `window`. Dropped when a newer claim took
 * its place (a model switch); a read that failed or came back with no breakdown is a miss, asked
 * again at the next measurement.
 */
export const afterCompactRead = (
  u: Usage,
  window: number,
  b: { rawMaxTokens: number; isAutoCompactEnabled: boolean } | null | undefined,
): Usage =>
  u.compactFor !== window
    ? u
    : b
      ? { ...u, compactWindow: compactWindowOf(b, window), compactMisses: 0 }
      : { ...u, compactWindow: null, compactFor: 0, compactMisses: u.compactMisses + 1 }

/** A new main-loop model may compact in another window (`modelSettings`): read afresh at the next measurement. */
export const forgetCompactRead = (u: Usage): Usage => ({ ...u, compactWindow: null, compactFor: 0, compactMisses: 0 })

/**
 * A main-loop request about to go out, and whether `$.session.usage()` reports a fill for it. Claude Code
 * reports none until the first response after a new session, a /clear or a compaction. So no fill after a
 * response came back means the context was compacted (a /clear resets `hasFill` before this). It counts as an
 * estimate, and only until session.compact reaches ALMods, whose count is the real one.
 */
export const afterFillRead = (u: Usage, hasFill: boolean, now: number): { usage: Usage; isCompaction: boolean } => {
  if (hasFill) return { usage: u.hasFill ? u : { ...u, hasFill: true }, isCompaction: false }
  if (!u.hasFill) return { usage: u, isCompaction: false }
  if (u.isCompactHooked) return { usage: { ...u, hasFill: false }, isCompaction: false }
  return {
    usage: { ...u, hasFill: false, compactions: u.compactions + 1, lastCompactAt: now, isCompactEstimate: true },
    isCompaction: true,
  }
}

/** A main-loop response came back: the context has a fill until the next compaction. */
export const afterResponse = (u: Usage): Usage => (u.hasFill ? u : { ...u, hasFill: true })

/**
 * session.compact reached ALMods, so the guard isn't in the way and every compaction will reach it.
 * An estimate made before it was something else (a rewind to the first prompt reads the same): dropped.
 */
export const afterCompactHooked = (u: Usage): Usage =>
  u.isCompactHooked ? u : { ...u, isCompactHooked: true, ...(u.isCompactEstimate ? { compactions: 0, lastCompactAt: null, isCompactEstimate: false } : {}) }

/** The compaction icon: a package (U+1F4E6), the chat packed small like an archive; it reads better than the grey clamp. */
export const COMPACT_ICON = '\u{1F4E6}'

/** The clear button's icon: a paintbrush (U+1F58C), in its emoji form; it runs `/clear`. */
export const CLEAR_ICON = '\u{1F58C}\uFE0F'

/** The compaction count as the narrow pane marks it: `📦 2`, or `📦 ~2` when estimated; empty before the first. */
export const compactMark = (u: Pick<Usage, 'compactions' | 'isCompactEstimate'>) =>
  u.compactions > 0 ? `${COMPACT_ICON} ${u.isCompactEstimate ? '~' : ''}${u.compactions}` : ''

/** The compaction count beside the compact button, whose 📦 it shares: `×2`, or `×~2` when estimated; empty before the first. */
export const compactCount = (u: Pick<Usage, 'compactions' | 'isCompactEstimate'>) =>
  u.compactions > 0 ? `×${u.isCompactEstimate ? '~' : ''}${u.compactions}` : ''

/** What the compaction count means, for its tooltip. */
export const compactHint = (u: Pick<Usage, 'compactions' | 'isCompactEstimate'>) =>
  `${plural(u.compactions, 'compattazione', 'compattazioni')} del contesto${u.isCompactEstimate ? ' (numero stimato)' : ''}`

/** A gauge of `width` cells: ▰ filled, ▱ empty. */
export const gauge = (pct: number, width: number) => {
  const full = Math.max(0, Math.min(width, Math.round((pct / 100) * width)))
  return { on: '▰'.repeat(full), off: '▱'.repeat(width - full) }
}

/** A rate-limit reading as the pane keeps it, its ISO reset time turned into ms since the epoch. */
export const limitOf = (r: { kind: string; percentUsed: number; resetsAt?: string }) => {
  const at = r.resetsAt ? Date.parse(r.resetsAt) : NaN
  return { kind: r.kind, pct: r.percentUsed, resetsAt: Number.isFinite(at) ? at : null }
}

/** Time left until a window resets, its two largest units: `25m`, `3h10m`, `4g2h`; empty when unknown or past. */
export const fmtResetIn = (resetsAt: number | null | undefined, now: number) => {
  if (resetsAt === null || resetsAt === undefined || resetsAt <= now) return ''
  const m = Math.max(1, Math.floor((resetsAt - now) / 60_000))
  const d = Math.floor(m / 1440)
  const h = Math.floor((m % 1440) / 60)
  if (d > 0) return `${d}g${h}h`
  return h > 0 ? `${h}h${String(m % 60).padStart(2, '0')}m` : `${m}m`
}

/** A rate-limit window's short name: `five_hour` → `5h`, `seven_day_opus` → `7d opus`. */
export const limitLabel = (kind: string) =>
  kind
    .replace(/five[_ -]?hours?/i, '5h')
    .replace(/seven[_ -]?days?/i, '7d')
    .replace(/[_-]+/g, ' ')
    .trim()

// ---------------------------------------------------------------- ALMods: icons, colours, Italian labels

/** Who a log line is from, as the log names and colours it. */
export const WHO_MAIN = 'main'
export const WHO_GATE = 'permessi'
export const WHO_YOU = 'tu'

/** The counters' icons: emoji, each two cells wide. */
export const ICON_5H = '🕔'
export const ICON_7D = '📅'

/** The icon drawn in place of the `ctx` label. */
export const CTX_ICON = '🧠'
/** The time an agent has run, before its clock on a card. */
export const TIME_ICON = '⏱️'

/**
 * A rate-limit window as an icon and what is left of its name: `five_hour` → 🕔, `seven_day` → 📅,
 * `seven_day_opus` → 📅 opus. Kinds without an icon keep their short label.
 */
export const limitIcon = (kind: string): { icon: string; rest: string } => {
  const label = limitLabel(kind)
  const m = /^(5h|7d)\b\s*(.*)$/.exec(label)
  if (!m) return { icon: '', rest: label }
  return { icon: m[1] === '5h' ? ICON_5H : ICON_7D, rest: m[2] ?? '' }
}

/** A gauge's colour by how much is used: green below 50%, amber below 80%, red from 80%. */
export const pctColor = (pct: number, c: Pick<Colors, 'gate' | 'amber' | 'warn'>) => (pct >= 80 ? c.warn : pct >= 50 ? c.amber : c.gate)

/** The architect's inferred moments, as the pane shows them. */
export const MOMENT_IT: Record<Moment, string> = {
  'before a plan': 'prima del piano',
  'error repeats': 'errori ripetuti',
  'before done': 'prima della fine',
}

/** An agent's status, as the pane shows it. */
export const STATUS_IT: Record<AgentCard['status'], string> = {
  running: 'in corso',
  done: 'finito',
  stopped: 'fermato',
  failed: 'fallito',
}

/** The gate's tool families, as the pane labels them; each one's hotkey is its first letter. */
export const BUCKET_IT: Record<Bucket, string> = { file: 'file', shell: 'shell', other: 'altro' }

// ---------------------------------------------------------------- ALMods: saved sessions

/** The folder Claude Code keeps a project's transcripts in: its path with every other character than a letter or digit as `-`. */
export const projectKey = (cwd: string) => cwd.replace(/[^A-Za-z0-9]/g, '-')

/** How many saved sessions the panel and `/almods sessioni` list. */
export const MAX_SESSIONS = 25

const textOf = (content: unknown): string => {
  if (typeof content === 'string') return content
  if (Array.isArray(content)) {
    for (const b of content) {
      if (isObject(b) && b.type === 'text' && typeof b.text === 'string') return b.text
    }
  }
  return ''
}

/**
 * A session's title from the start and the end of its transcript (JSON lines, either cut mid-line): the
 * last title the person set (`/rename`), else the last one Claude Code wrote, else its summary, else the
 * first prompt the person typed. Empty when none is there.
 */
export const sessionTitle = (head: string, tail: string) => {
  let custom = ''
  let ai = ''
  let summary = ''
  let prompt = ''
  for (const raw of `${head}\n${tail}`.split('\n')) {
    const lineText = raw.trim()
    if (!lineText.startsWith('{') || !lineText.endsWith('}')) continue
    let o: unknown
    try {
      o = JSON.parse(lineText)
    } catch {
      continue
    }
    if (!isObject(o)) continue
    if (o.type === 'custom-title' && typeof o.customTitle === 'string') custom = o.customTitle
    else if (o.type === 'ai-title' && typeof o.aiTitle === 'string') ai = o.aiTitle
    else if (o.type === 'summary' && typeof o.summary === 'string') summary = o.summary
    else if (!prompt && o.type === 'user' && o.isMeta !== true && isObject(o.message)) {
      const t = textOf(o.message.content).trim()
      if (t && !t.startsWith('<')) prompt = t
    }
  }
  return shorten(redact(custom || ai || summary || prompt), 80)
}

/** When a session last changed, local time: `08/12 13:05`. */
export const fmtWhen = (ms: number) => {
  if (!(ms > 0)) return '--/-- --:--'
  const d = new Date(ms)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`
}

/** An agent status in Italian, the status itself when it has no translation. */
export const statusIt = (s: string) => (STATUS_IT as Record<string, string>)[s] ?? s

/** The icon of the prompt cache's counter. */
export const CACHE_ICON = '⏳'

/** The prompt cache's lifetimes, as Claude Code names them. */
export type Ttl = '5m' | '1h'
export const TTL_MS: Record<Ttl, number> = { '5m': 5 * 60_000, '1h': 60 * 60_000 }

/**
 * The cache lifetime Claude Code uses, in its own order: FORCE_PROMPT_CACHING_5M, CLAUDE_CODE_PROMPT_CACHE_TTL,
 * the `promptCacheTtl` setting, ENABLE_PROMPT_CACHING_1H; else 1 hour on a subscription within its limits
 * (it reports rate limits), 5 minutes otherwise.
 */
export const resolveTtl = (o: { force?: string; env?: string; setting?: unknown; enable1h?: string; limits: readonly { pct: number }[] }): Ttl => {
  const yes = (v?: string) => v !== undefined && ['1', 'true', 'yes', 'on'].includes(v.trim().toLowerCase())
  const ttl = (v: unknown): Ttl | null => (v === '5m' || v === '1h' ? v : null)
  if (yes(o.force)) return '5m'
  const fromEnv = ttl(o.env)
  if (fromEnv) return fromEnv
  const fromSetting = ttl(o.setting)
  if (fromSetting) return fromSetting
  if (yes(o.enable1h)) return '1h'
  return o.limits.length > 0 && o.limits.every(l => l.pct < 100) ? '1h' : '5m'
}

const pad2 = (n: number) => String(n).padStart(2, '0')

/** A countdown: `m:ss`, `h:mm:ss`, or `Ng h:mm:ss` past a day. */
export const countdown = (ms: number) => {
  const t = Math.max(0, Math.ceil(ms / 1000))
  const d = Math.floor(t / 86_400)
  const h = Math.floor((t % 86_400) / 3600)
  const m = Math.floor((t % 3600) / 60)
  const s = t % 60
  if (d > 0) return `${d}g ${h}:${pad2(m)}:${pad2(s)}`
  return h > 0 ? `${h}:${pad2(m)}:${pad2(s)}` : `${m}:${pad2(s)}`
}

/** When a window renews, local time: `14:30` for the 5-hour window, `12/12 14:30` for the weekly one. */
export const fmtResetAt = (resetsAt: number | null | undefined, isWeekly: boolean) => {
  if (resetsAt === null || resetsAt === undefined || !Number.isFinite(resetsAt)) return ''
  const d = new Date(resetsAt)
  const time = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
  return isWeekly ? `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)} ${time}` : time
}

/** What a counter of the 2x2 grid shows: the props of hooks/meter.tsx, which does the same arithmetic live. */
export type MeterInput = {
  icon: string
  width: number
  pct: number
  text: string
  extra: string
  until: number | null
  drain: { at: number; ttlMs: number } | null
  idle: string
}

/** A counter drawn at `now`: its bar takes the cell's free width; `extra` is dropped first when the cell is short. */
export const meterModel = (p: MeterInput, now: number) => {
  let pct = p.pct
  let text = p.text
  let extra = p.extra
  if (p.drain) {
    const left = p.drain.at + p.drain.ttlMs - now
    pct = left > 0 ? 100 - (left / p.drain.ttlMs) * 100 : 100
    text = left > 0 ? countdown(left) : p.idle
  }
  if (p.until !== null) extra = p.until > now ? `(${countdown(p.until - now)})` : ''
  const fixed = cellWidth(p.icon) + 2 + cellWidth(text)
  const shown = extra && p.width - (fixed + 1 + cellWidth(extra)) >= 4 ? `${text} ${extra}` : text
  const bar = Math.max(2, p.width - (cellWidth(p.icon) + 2 + cellWidth(shown)))
  const full = Math.max(0, Math.min(bar, Math.round((Math.max(0, Math.min(100, pct)) / 100) * bar)))
  return { on: '▰'.repeat(full), off: '▱'.repeat(bar - full), text: shown, pct }
}

// ---------------------------------------------------------------- redaction

// Each pattern runs in time linear in its input: redact sees whole commands, prompts and answers before
// they are cut, inside hooks a tool call waits on. A pattern that can start at many points of one run of
// characters and scan to the run's end each time (`\b` before a class that holds `-` or `.`) is quadratic.
const SECRETS: [RegExp, string][] = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g, '•••'],
  [/(authorization\s*[:=]\s*)(bearer\s+|basic\s+)?\S+/gi, '$1$2•••'],
  [/\b(bearer)\s+[A-Za-z0-9._~+/-]{8,}=*/gi, '$1 •••'],
  [/\b(sk|pk|rk|ghp|gho|ghs|ghu|ghr|github_pat|xox[abprs])[-_][A-Za-z0-9_-]{8,}/g, '•••'],
  [/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g, '•••'],
  [/\bAIza[0-9A-Za-z_-]{35}/g, '•••'],
  // A JWT: three base64url parts, the first a JSON header. Not `\b`: that would start at each `eyJ` after a `-`.
  [/(?<![A-Za-z0-9_-])eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]+/g, '•••'],
  [/\bATATT[A-Za-z0-9_=-]{10,}/g, '•••'],
  // The quote a key may end on is JSON's: {"password":"x"}. An unquoted value runs to whitespace, commas and all.
  [/((?:api[_-]?key|access[_-]?token|token|secret|password|passwd|pwd)["']?\s*[=:]\s*)("[^"]*"|'[^']*'|\S+)/gi, '$1•••'],
  [/(--(?:token|password|api-key|secret)[= ])("[^"]*"|'[^']*'|\S+)/gi, '$1•••'],
  [/(\b[A-Z][A-Z0-9_]*(?:KEY|TOKEN|SECRET|PASSWORD)=)\S+/g, '$1•••'],
  // The password of a URL's user, any scheme, `/` and all (an AWS secret key has them). It ends before the
  // next `://`, so a try started at one `://` never scans past another.
  [/(:\/\/[^\s/:@]+:)(?:(?!:\/\/)[^\s@])+@/g, '$1•••@'],
]

/** What the gate drill-down may store: credentials masked before anything is written to state. */
export const redact = (s: string) => SECRETS.reduce((t, [re, to]) => t.replace(re, to), s)

// ---------------------------------------------------------------- tools and gate

const FILE_TOOLS = new Set(['Read', 'Edit', 'Write', 'NotebookEdit', 'Glob', 'Grep'])
const SHELL_TOOLS = new Set(['Bash', 'PowerShell'])
export const EDIT_TOOLS = new Set(['Edit', 'Write', 'NotebookEdit'])

export const bucketOf = (tool: string): Bucket =>
  FILE_TOOLS.has(tool) ? 'file' : SHELL_TOOLS.has(tool) ? 'shell' : 'other'

/** One line saying what a call was about: its command, path or pattern; redacted. */
export const describeInput = (tool: string, input: unknown) => {
  const i = isObject(input) ? input : {}
  const path = typeof i.file_path === 'string' ? i.file_path.split(/[\\/]/).slice(-2).join('/') : ''
  const what =
    typeof i.command === 'string'
      ? i.command
      : path || (typeof i.pattern === 'string' ? i.pattern : typeof i.url === 'string' ? i.url : typeof i.description === 'string' ? i.description : '')
  return redact(what ? `${tool} → ${what}` : tool)
}

/** Keeps the last `max` checks, but never drops a pending ask: its settle must still find it. */
export const trimRecent = (list: Check[], max: number): Check[] => {
  let extra = list.length - max
  if (extra <= 0) return list
  const out: Check[] = []
  for (const c of list) {
    if (extra > 0 && c.verdict !== 'ask') {
      extra -= 1
      continue
    }
    out.push(c)
  }
  return out.slice(-max * 2)
}

export const recordCheck = (g: Gate, c: Check): Gate => {
  const t = g.totals[c.bucket]
  return {
    recent: trimRecent([...g.recent, c], 80),
    totals: { ...g.totals, [c.bucket]: { ...t, [c.verdict]: t[c.verdict] + 1 } },
  }
}

/** An `ask` settled by the call that followed it: it ran (cleared) or was refused (deny). */
export const settleCheck = (g: Gate, id: string, didRun: boolean): Gate => {
  const c = g.recent.find(r => r.id === id && r.verdict === 'ask')
  if (!c) return g
  const verdict = didRun ? 'cleared' : 'deny'
  const t = g.totals[c.bucket]
  return {
    recent: g.recent.map(r => (r === c ? { ...r, verdict } : r)),
    totals: { ...g.totals, [c.bucket]: { ...t, ask: Math.max(0, t.ask - 1), [verdict]: t[verdict] + 1 } },
  }
}

export const gateSummary = (g: Gate) => {
  const all = (['file', 'shell', 'other'] as const).reduce(
    (s, k) => ({
      rule: s.rule + g.totals[k].rule,
      ask: s.ask + g.totals[k].ask,
      cleared: s.cleared + g.totals[k].cleared,
      deny: s.deny + g.totals[k].deny,
    }),
    { ...ZERO },
  )
  return { ...all, total: all.rule + all.ask + all.cleared + all.deny }
}

// ---------------------------------------------------------------- turn and architect

/**
 * The turn after one tool call. Errors count in the main loop only (a subagent's failure is its
 * own); edits count from every loop, so delegated work still reaches "before done".
 */
export const afterCall = (t: Turn, c: { inSubagent: boolean; hasFailed: boolean; isEdit: boolean }): Turn => ({
  ...t,
  errorStreak: c.inSubagent ? t.errorStreak : c.hasFailed ? t.errorStreak + 1 : 0,
  errors: t.errors + (!c.inSubagent && c.hasFailed ? 1 : 0),
  edits: t.edits + (c.isEdit ? 1 : 0),
})

/** Which of the architect's three moments a consult falls at: an inference over this turn so far. */
export const momentOf = (t: Pick<Turn, 'edits' | 'errorStreak'>): Moment =>
  t.errorStreak >= 2 ? 'error repeats' : t.edits === 0 ? 'before a plan' : 'before done'

export const startConsult = (a: Architect, c: { id: string; at: number; moment: Moment; via: string }): Architect =>
  a.consults.some(x => x.id === c.id) ? a : { ...a, consults: [...a.consults, { ...c, endAt: null }].slice(-40) }

/** Ends the open consult (the latest without an end), or the one named. */
export const endConsult = (a: Architect, at: number, advice: string | null, id?: string): Architect => {
  const open = [...a.consults].reverse().find(c => c.endAt === null && (id === undefined || c.id === id))
  return {
    ...a,
    consults: a.consults.map(c => (c === open ? { ...c, endAt: at } : c)),
    lastAdvice: advice ?? a.lastAdvice,
  }
}

export const isAdvising = (a: Architect) => a.consults.some(c => c.endAt === null)

/** A one-row timeline of consults across `width` cells: ◆ a consult, ━ while it ran. */
export const consultTimeline = (a: Architect, now: number, width: number) => {
  if (a.consults.length === 0 || width < 4) return '─'.repeat(Math.max(0, width))
  const first = a.consults[0]?.at ?? now
  const span = Math.max(1, now - first)
  const cells = Array.from({ length: width }, () => '─')
  for (const c of a.consults) {
    const from = Math.min(width - 1, Math.floor(((c.at - first) / span) * (width - 1)))
    const to = Math.min(width - 1, Math.floor((((c.endAt ?? now) - first) / span) * (width - 1)))
    for (let i = from + 1; i <= to; i += 1) cells[i] = '━'
    cells[from] = '◆'
  }
  return cells.join('')
}

export const receiptOf = (t: Turn, o: { durationMs: number; agentsSince: number; costNow: number | null; reason: string }): Receipt => ({
  durationMs: o.durationMs,
  agents: o.agentsSince,
  edits: t.edits,
  errors: t.errors,
  costDelta: o.costNow !== null && t.costAtStart !== null && o.costNow - t.costAtStart >= 0.005 ? o.costNow - t.costAtStart : null,
  reason: o.reason,
})

// ---------------------------------------------------------------- agents and loops

type StepUsage = { input_tokens?: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number; output_tokens?: number } | null

/** A card after one of its model requests: its context is the latest step's whole input; tokens sent and output add up. */
export const applyStep = (c: AgentCard, s: { model: string; usage: StepUsage; stopReason: string | null }): AgentCard => {
  const u = s.usage ?? {}
  const ctx = (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0)
  return {
    ...c,
    model: c.model || s.model,
    steps: c.steps + 1,
    ctx: ctx > 0 ? ctx : c.ctx,
    sent: c.sent + ctx,
    out: c.out + (u.output_tokens ?? 0),
    lastStop: s.stopReason,
  }
}

export const noteTool = (c: AgentCard, n: ToolNote): AgentCard => ({ ...c, tools: [...c.tools, n].slice(-3) })

/** A surface module's fault key, `desktop:spinner.tsx`, from `hooks/spinner.tsx` or `hooks\spinner.tsx` alike. */
export const faultKey = (surface: string, module: string) => `${surface}:${module.split(/[\\/]/).pop()}`

/** A card whose agent was resumed after it finished (SendMessage): running again, its clock from its first spawn. */
export const resumeCard = (c: AgentCard): AgentCard => ({ ...c, status: 'running', endedAt: null })

/**
 * A spawned card joins the list. An id already there is that agent resumed: its card runs again
 * where it stands, with its tallies and the new task and model, so no two cards share keys.
 */
export const addCard = (cards: AgentCard[], card: AgentCard): AgentCard[] =>
  cards.some(c => c.id === card.id)
    ? cards.map(c => (c.id === card.id ? resumeCard({ ...c, description: card.description || c.description, model: card.model || c.model }) : c))
    : [...cards, card].slice(-24)

export const stepLoop = (loops: Loop[], id: string, at: number): Loop[] => {
  const found = loops.find(l => l.id === id)
  const next = found
    ? loops.map(l => (l === found ? { ...l, steps: l.steps + 1, lastAt: at } : l))
    : [...loops, { id, steps: 1, firstAt: at, lastAt: at, isDone: false }]
  return next.slice(-60)
}

export const LOOP_ACTIVE_MS = 15_000
export const isLoopActive = (l: Loop, now: number) => !l.isDone && now - l.lastAt < LOOP_ACTIVE_MS

/** Swimlane geometry: each agent's bar on one shared axis from the first spawn to now. */
export const lanes = (cards: AgentCard[], now: number, width: number) => {
  const start = Math.min(...cards.map(c => c.spawnedAt).filter(n => n > 0), now)
  const span = Math.max(1, now - start)
  return cards.map(c => {
    const from = Math.floor(((Math.max(c.spawnedAt, start) - start) / span) * width)
    const to = Math.max(from + 1, Math.ceil((((c.endedAt ?? now) - start) / span) * width))
    return { id: c.id, before: Math.min(from, width), bar: Math.min(to, width) - Math.min(from, width), after: width - Math.min(to, width) }
  })
}

// ---------------------------------------------------------------- layout

/** How many agent cards sit side by side in `width` cells, 20 each and a gap between: at least one, at most `maxCards`. More agents than that draw as swimlanes. */
export const cardsFit = (width: number, maxCards: number) => Math.max(1, Math.min(maxCards, Math.floor((width + 1) / 21)))

/**
 * The first lane a window of `rows` shows over `n` agents: `top` kept in range, or the last rows when
 * `top` is null (the window follows the newest agent until the person scrolls up).
 */
export const laneTop = (top: number | null | undefined, n: number, rows: number) => {
  const last = Math.max(0, n - Math.max(1, rows))
  return top === null || top === undefined ? last : Math.max(0, Math.min(last, Math.trunc(top)))
}

/** The window's top after a move of `by` lanes: null again at the end, so it goes back to following. */
export const laneScroll = (top: number | null | undefined, by: number, n: number, rows: number): number | null => {
  const last = Math.max(0, n - Math.max(1, rows))
  const to = Math.max(0, Math.min(last, laneTop(top, n, rows) + by))
  return to >= last ? null : to
}

/**
 * Rows for the boxes whose lists scroll, out of the `budget` they share: each first its least (all it
 * holds, when that is fewer), then what is left split evenly among those that still hold more, a box never
 * past what it holds nor past its `cap`. A box that holds little gives its share to the others.
 */
export const shareRows = (budget: number, boxes: { want: number; min: number; cap?: number }[]): number[] => {
  const got = boxes.map(b => Math.max(0, Math.min(b.want, b.min)))
  const cap = boxes.map((b, i) => Math.max(got[i]!, Math.min(b.want, b.cap ?? b.want)))
  let left = Math.trunc(budget) - got.reduce((t, x) => t + x, 0)
  while (left > 0) {
    const open = got.map((_, i) => i).filter(i => got[i]! < cap[i]!)
    if (open.length === 0) break
    const each = Math.floor(left / open.length)
    if (each === 0) {
      for (const i of open.slice(0, left)) got[i] = got[i]! + 1
      break
    }
    for (const i of open) {
      const add = Math.min(each, cap[i]! - got[i]!)
      got[i] = got[i]! + add
      left -= add
    }
  }
  return got
}

/** The first row of a window of `rows` over `n`, kept inside the list. */
export const windowTop = (top: number | null | undefined, n: number, rows: number) => Math.max(0, Math.min(n - rows, Math.trunc(top ?? 0)))

/** How many log lines fit: what the other panels leave, never fewer than 4 nor more than 8. */
export const logRows = (bodyRows: number, used: number) => Math.max(4, Math.min(8, bodyRows - used - 3))

/** Legend items that fit on one row of `width` cells, in order; the rest are dropped. */
export const fitLegend = <T extends { label: string }>(items: T[], width: number) => {
  const out: T[] = []
  let used = 0
  for (const it of items) {
    const w = it.label.length + 4
    if (used + w > width) break
    out.push(it)
    used += w
  }
  return out
}

/** Emoji a terminal draws two cells wide: ⌚⌛, ⏩-⏳, and the pictographs from U+1F300. */
const isWide = (cp: number) => cp >= 0x1f300 || cp === 0x231a || cp === 0x231b || (cp >= 0x23e9 && cp <= 0x23f3)

/** The cells a string takes in a terminal: one per character, two for an emoji such as 🧠. */
/** Code points a terminal draws in no cell: the variation selectors and the zero-width joiner. */
const isZeroWidth = (cp: number) => cp === 0xfe0e || cp === 0xfe0f || cp === 0x200d

export const cellWidth = (s: string) =>
  [...s].reduce((n, ch) => {
    const cp = ch.codePointAt(0) ?? 0
    return n + (isZeroWidth(cp) ? 0 : isWide(cp) ? 2 : 1)
  }, 0)

/**
 * A folder's path in `room` cells, split for colouring: `head` is the path up to the folder, `name` the
 * folder. The whole path when it fits, else the root and its first level with `…` for the folders between
 * (`C:\\Users\\…\\ALMods`), else `…` and the folder, else the folder cut at its end. The separator is the
 * path's own.
 */
export const shortPath = (path: string, room: number): { head: string; name: string } => {
  const trimmed = path.replace(/(?<=.)[\\/]+$/, '')
  const sep = trimmed.includes('\\') ? '\\' : '/'
  const parts = trimmed.split(/[\\/]+/)
  const name = parts[parts.length - 1] ?? ''
  if (parts.length < 2 || !name) return { head: '', name: shorten(trimmed, room) }
  const fits = (head: string) => cellWidth(head) + cellWidth(name) <= room
  const whole = parts.slice(0, -1).join(sep) + sep
  if (fits(whole)) return { head: whole, name }
  if (parts.length > 3) {
    const lead = `${parts[0]}${sep}${parts[1]}${sep}…${sep}`
    if (fits(lead)) return { head: lead, name }
  }
  const dots = `…${sep}`
  if (fits(dots)) return { head: dots, name }
  return { head: '', name: shorten(name, room) }
}

/**
 * The project's root and the session's current folder on one line, in `room` cells: the path before the
 * root (`head`, shortened as shortPath does), the root's name, then what leads to the current folder
 * (`mid`: the separator, or `\\…\\` for the folders between) and its name (`cur`). `mid` and `cur` are
 * empty when the two are the same folder; a current folder outside the root follows it after ` → `.
 */
export const projectPath = (root: string, cwd: string, room: number): { head: string; root: string; mid: string; cur: string } => {
  const base = root || cwd
  const norm = (x: string) => x.replace(/\\/g, '/').replace(/(?<=.)\/+$/, '')
  const nocase = /^[a-z]:/i.test(norm(base))
  const key = (x: string) => (nocase ? norm(x).toLowerCase() : norm(x))
  const sep = base.includes('\\') ? '\\' : '/'
  let mid = ''
  let cur = ''
  if (root && cwd && key(root) !== key(cwd)) {
    const r = key(root)
    const inside = key(cwd).startsWith(r.endsWith('/') ? r : `${r}/`)
    const rel = inside ? norm(cwd).slice(norm(root).replace(/\/$/, '').length).split('/').filter(Boolean) : []
    cur = (inside ? rel[rel.length - 1] : norm(cwd).split('/').filter(Boolean).pop()) ?? ''
    mid = !inside ? ' → ' : rel.length > 1 ? `${sep}…${sep}` : sep
    if (!cur) mid = ''
  }
  const tail = cellWidth(mid) + cellWidth(cur)
  const p = shortPath(base, Math.max(1, room - tail))
  return { head: p.head, root: p.name, mid, cur }
}

/**
 * How many pieces of a line fit in `room` cells, in order from the start: each piece is `lead` extra cells
 * then `width`, and pieces sit `gap` cells apart. The rest are left out, as the legend's items are.
 */
export const piecesThatFit = (pieces: readonly { width: number; lead?: number }[], room: number, gap: number) => {
  let used = 0
  for (let i = 0; i < pieces.length; i += 1) {
    const p = pieces[i]!
    const next = used + (i > 0 ? gap : 0) + (p.lead ?? 0) + p.width
    if (next > room) return i
    used = next
  }
  return pieces.length
}

/**
 * How many marks (■ ✗ ● ○ ✓) a row of `cells` columns holds. A terminal draws each mark in one
 * cell; a graphical surface draws them wider (■ measured about 1.4 cells on the desktop app), so
 * there a row holds fewer and its newest marks still show.
 */
export const marksIn = (cells: number, isTerminal: boolean) => (isTerminal ? cells : Math.floor(cells / 1.5))

/** A card's title row: the task in the agent's own words, the type only when there is none. */
export const cardTitle = (c: AgentCard) => c.description || c.type

/** A title split over two rows at a word boundary: `first` cells on row one, `rest` on row two. */
export const titleLines = (title: string, first: number, rest: number): [string, string] => {
  const t = title.replace(/\s+/g, ' ').trim()
  if (t.length <= first) return [t, '']
  const cut = t.lastIndexOf(' ', first)
  const at = cut > 0 ? cut : first
  return [t.slice(0, at).trim(), shorten(t.slice(at), rest)]
}

/**
 * What a turn's opening text was, for the log: the person's words, or for a turn the engine
 * opened with a tagged message (a subagent's hand-back, a task notification), that message's kind.
 */
export const promptLine = (text: string): { who: string; text: string } => {
  const tag = /^\s*<([a-z][\w-]*)/i.exec(text)?.[1]
  if (!tag) return { who: WHO_YOU, text: shorten(text, 70) }
  const from = /\bfrom="([^"]+)"/.exec(text)?.[1]
  return { who: 'motore', text: shorten(`${tag.replace(/[-_]/g, ' ')}${from ? ` da ${from.slice(0, 8)}` : ''}`, 70) }
}

/**
 * A subagent's hand-back message: who sent it and the first line of what it said. The report
 * follows a framing header in the message; without one, the first line after the opening tag.
 */
export const handbackOf = (text: string): { from: string; body: string } | null => {
  const from = /^\s*<agent-message\s+from="([^"]+)"/.exec(text)?.[1]
  if (!from) return null
  const afterHeader = text.split(/The report follows:\s*\n/)[1]
  const rest = afterHeader ?? text.replace(/^\s*<agent-message[^>]*>/, '')
  const body =
    rest
      .split('\n')
      .map(l => l.trim())
      .find(l => l && !l.startsWith('[') && !l.startsWith('<') && !l.startsWith('</')) ?? ''
  return body ? { from, body } : null
}

/** The advice line a pane shows for a report: its first real line, credentials masked, markdown markers stripped, cut to 160. */
export const adviceLine = (report: string) => {
  const first = report.split('\n').map(l => l.trim()).find(l => l && !l.startsWith('[') && !l.startsWith('<')) ?? ''
  return shorten(redact(first).replace(/\*\*|__/g, '').replace(/^[#>*\s-]+/, ''), 160)
}

export const elapsedOf = (c: AgentCard, now: number) => (c.endedAt ?? now) - c.spawnedAt

// ---------------------------------------------------------------- sounds

export type SoundKey = keyof SoundPrefs
export const SOUND_KEYS: readonly SoundKey[] = ['fine', 'risposta']
/** Where Windows keeps its own sounds. */
export const SOUND_DIR = 'C:/Windows/Media'
/** Off until turned on: the settings may already make their own sounds at these moments. */
export const DEFAULT_SOUNDS: SoundPrefs = {
  fine: { on: false, file: 'Windows Notify Calendar.wav' },
  risposta: { on: false, file: 'Windows Exclamation.wav' },
}
export const SOUND_LABEL: Record<SoundKey, string> = { fine: 'attività finita', risposta: 'serve una risposta' }

/** A file name the sound player may be handed: a plain `.wav` name, no folder, no quote. */
export const isSoundFile = (f: unknown): f is string => typeof f === 'string' && /^[\w .()-]{1,80}\.wav$/i.test(f)

/** Stored sound settings read over their defaults; a bad file name falls back to the default. */
export function normalizeSounds(v: unknown): SoundPrefs {
  const o = isObject(v) ? v : {}
  const cue = (k: SoundKey) => {
    const c = isObject(o[k]) ? (o[k] as Record<string, unknown>) : {}
    return { on: c.on === true, file: isSoundFile(c.file) ? c.file : DEFAULT_SOUNDS[k].file }
  }
  return { fine: cue('fine'), risposta: cue('risposta') }
}

// ---------------------------------------------------------------- early compaction

/** The early-compaction setting: at the end of a turn, compact once the context passes `pct` percent. */
export type ContextLimit = { on: boolean; pct: number }
export const LIMIT_MIN = 30
export const LIMIT_MAX = 95
export const LIMIT_STEP = 5
/** Off until turned on: Claude Code already compacts by itself near the full window. */
export const DEFAULT_LIMIT: ContextLimit = { on: false, pct: 70 }

/** A stored setting read over its default; a threshold out of range or off the 5% grid snaps back onto it. */
export function normalizeLimit(v: unknown): ContextLimit {
  const o = isObject(v) ? v : {}
  const n = typeof o.pct === 'number' && Number.isFinite(o.pct) ? o.pct : DEFAULT_LIMIT.pct
  return { on: o.on === true, pct: Math.max(LIMIT_MIN, Math.min(LIMIT_MAX, Math.round(n / LIMIT_STEP) * LIMIT_STEP)) }
}

/** The threshold a step up or down, held between LIMIT_MIN and LIMIT_MAX. */
export const stepLimit = (pct: number, dir: 1 | -1) => Math.max(LIMIT_MIN, Math.min(LIMIT_MAX, pct + dir * LIMIT_STEP))

/**
 * Whether a finished turn should compact now: the setting is on, the context's fill is known and at or past
 * the threshold, and no compaction has come since the last response (whose reading would be stale).
 */
export function shouldCompactEarly(limit: ContextLimit, pct: number | null, lastCompactAt: number | null, lastResponseAt: number | null): boolean {
  if (!limit.on || pct === null || pct < limit.pct) return false
  return !(lastCompactAt !== null && (lastResponseAt === null || lastCompactAt >= lastResponseAt))
}

/** The file before or after `current` in `files`, wrapping round; `current` when the list is empty. */
export function stepSound(files: readonly string[], current: string, dir: 1 | -1): string {
  if (files.length === 0) return current
  const i = files.indexOf(current)
  if (i < 0) return files[0] ?? current
  return files[(i + dir + files.length) % files.length] ?? current
}

/** A sound's name as the page shows it: no extension, no `Windows ` in front. */
export const soundName = (f: string) => f.replace(/\.wav$/i, '').replace(/^Windows /, '')

// ---------------------------------------------------------------- previews (artifacts)

export const MAX_PREVIEWS = 5
/** The artifacts server's tools that publish a page and answer with its link. */
export const isPublishTool = (tool: string) => /claude-artifacts__(publish_version|publish_files|edit_version|create_from_type|copy_file)$/.test(tool)
/** A claude.ai link the panel may draw and hand to the browser: https, claude.ai, no space or quote. */
export const isPreviewUrl = (u: unknown): u is string => typeof u === 'string' && /^https:\/\/claude\.ai\/[^\s"'<>\\]{1,400}$/.test(u)

/** The first claude.ai artifact link in a tool's answer, whatever its shape. */
export function previewUrlIn(answer: unknown): string | null {
  let text = ''
  try {
    text = typeof answer === 'string' ? answer : JSON.stringify(answer) ?? ''
  } catch {
    return null
  }
  const found = text.replace(/\\\//g, '/').match(/https:\/\/claude\.ai\/[^\s"'<>\)\]]+/g) ?? []
  return found.find(u => /artifact/i.test(u)) ?? found.find(isPreviewUrl) ?? null
}

/** A new preview on top; the same link again moves up with its newer title. */
export function addPreview(list: readonly Preview[], p: Preview): Preview[] {
  return [p, ...list.filter(x => x.url !== p.url)].slice(0, MAX_PREVIEWS)
}

/** A prompt that asks for a preview, in Italian or English. */
export const asksPreview = (prompt: string) =>
  // An agent's report or a task notice handed in as a prompt is not the person asking.
  !/<agent-message\b|<task-notification\b|\[Subagent hand-back\]/.test(prompt) && /\banteprim[ae]\b|\bpreview(s)?\b/i.test(prompt)

/** What the model is told when a prompt asks for a preview. */
export const PREVIEW_HINT =
  "ALMods: l'utente chiede un'anteprima. Producila come artefatto pubblicato con il server claude-artifacts (publish_version o publish_files) e riporta il link: ALMods lo mostra nel pannello con i pulsanti per aprirlo nel browser."

// ---------------------------------------------------------------- plans

export const MAX_PLANS = 60
export const MAX_PLAN_ITEMS = 60

/** One task of a task list, read leniently from its JSON file; null when it is not one. */
export function parseTaskFile(text: string): { id: string; item: PlanItem; description: string } | null {
  let o: unknown
  try {
    o = JSON.parse(text)
  } catch {
    return null
  }
  if (!isObject(o) || typeof o.subject !== 'string') return null
  const status = o.status === 'completed' ? 'done' : o.status === 'in_progress' ? 'doing' : 'todo'
  return {
    id: String(o.id ?? ''),
    item: { text: stripControl(o.subject).slice(0, 200), status },
    description: typeof o.description === 'string' ? stripControl(o.description) : '',
  }
}

/** A TodoWrite list as plan items. */
export function todosToItems(todos: unknown): PlanItem[] {
  return listOf<Record<string, unknown>>(todos)
    .filter(t => isObject(t) && typeof t.content === 'string')
    .slice(0, MAX_PLAN_ITEMS)
    .map(t => ({
      text: stripControl(String(t.content)).slice(0, 200),
      status: t.status === 'completed' ? 'done' : t.status === 'in_progress' ? 'doing' : 'todo',
    }))
}

/** A plan-mode file: its title (first heading), a summary (first prose line) and its checkboxes as items. */
/** How far a step got, from a word of its state: `fatto`, `✅`, `in corso`, `da fare`… */
export function stepStatus(word: string): PlanItem['status'] {
  const w = word.toLowerCase()
  if (/✅|✓|☑|\bfatt[oaie]\b|\bcomplet|\brealizzat|\bimplementat|\bchius[oaie]\b|\bdone\b|\bclosed\b|\bconclus/.test(w)) return 'done'
  if (/◐|⏳|🔄|in corso|in lavorazione|\bparzial|\bavviat|in realizzazione|in esecuzione|in progress|\bwip\b/.test(w)) return 'doing'
  return 'todo'
}

/** A section heading that names a state: `Da fare`, `Fatti`, `In corso`, `Completati`, `To do`, `Done`… */
const STATE_SECTION =
  /^(da fare|ancora da fare|aperti|aperte|fatt[oaie]|completat[oaie]|conclus[oaie]|chius[oaie]|realizzat[oaie]|in corso|in lavorazione|sospes[oaie]|todo|to do|done|doing|in progress|backlog|open|closed)\b/i

/**
 * A plan written as markdown: its title (first heading), a summary (a `Stato:` line, else the first prose
 * line) and its steps, read from whichever form it uses: checkboxes (`- [x]`), else the rows of a table
 * with a `Stato`/`Status` column, else its `Fase`/`Passo` headings or those marked ✅, else the items
 * listed under state sections (`## Da fare`, `## Fatti`).
 */
export function planFromMarkdown(text: string): { title: string; summary: string; items: PlanItem[] } {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/)
  const heading = lines.find(l => /^#{1,3}\s+\S/.test(l))
  const title = heading ? heading.replace(/^#{1,3}\s+/, '').trim() : ''
  const prose = lines.map(l => l.trim()).filter(l => l.length > 0 && !l.startsWith('#') && !/^[-*+]\s|^\d+[.)]\s|^```|^\||^>/.test(l))
  const state = prose.find(l => /^\**(stato|status)\b/i.test(l))
  const summary = (state ?? prose[0] ?? '').replace(/\*\*/g, '')
  const cut = (t: string) => stripControl(t.replace(/\*\*|`/g, '').trim()).slice(0, 200)

  const boxes: PlanItem[] = []
  for (const l of lines) {
    const m = /^\s*(?:[-*+]|\d+[.)])\s+\[([ xX~-])\]\s+(.*)$/.exec(l)
    if (!m || boxes.length >= MAX_PLAN_ITEMS) continue
    const mark = m[1] ?? ' '
    boxes.push({ text: cut(m[2] ?? ''), status: mark === 'x' || mark === 'X' ? 'done' : mark === ' ' ? 'todo' : 'doing' })
  }

  const rows: PlanItem[] = []
  let col = -1
  for (const l of lines) {
    if (!/^\s*\|/.test(l)) {
      col = -1
      continue
    }
    const cells = l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim())
    if (cells.every(c => /^:?-{2,}:?$/.test(c))) continue
    const at = cells.findIndex(c => /^\**(stato|status|esito)\**$/i.test(c))
    if (at >= 0) {
      col = at
      continue
    }
    if (col < 0 || rows.length >= MAX_PLAN_ITEMS) continue
    const name = cells.filter((_, i) => i !== col).slice(0, 2).join(' · ')
    rows.push({ text: cut(name), status: stepStatus(cells[col] ?? '') })
  }

  const heads: PlanItem[] = []
  for (const l of lines) {
    const m = /^#{2,4}\s+(.*)$/.exec(l)
    if (!m || heads.length >= MAX_PLAN_ITEMS) continue
    const h = m[1] ?? ''
    if (!/^(fase|passo|step|phase|f\d)\b|✅|⏳/i.test(h)) continue
    heads.push({ text: cut(h.replace(/✅|⏳/g, '')), status: stepStatus(h) })
  }

  // Lists filed under state sections (`## Da fare`, `## Fatti`, `## In corso`): each top-level item is a
  // step in its section's state; sub-headings in between (`### Magazzino`) keep the state.
  const listed: PlanItem[] = []
  let section: PlanItem['status'] | null = null
  for (const l of lines) {
    const h = /^#{2,4}\s+(.*)$/.exec(l)
    if (h) {
      const name = (h[1] ?? '').replace(/[*_`✅⏳]/g, '').trim()
      if (STATE_SECTION.test(name)) section = stepStatus(name)
      else if (/^#{2}\s/.test(l)) section = null
      continue
    }
    const m = /^[-*+]\s+(.*)$/.exec(l)
    if (!m || section === null || listed.length >= MAX_PLAN_ITEMS) continue
    const body = m[1] ?? ''
    const bold = /^\*\*(.+?)\*\*/.exec(body)
    listed.push({ text: cut(bold?.[1] ?? body), status: section })
  }

  const items = [boxes, rows, heads, listed, phaseItems(lines, cut), todoItems(lines, cut, title)].find(x => x.length > 0) ?? []
  return { title: stripControl(title).slice(0, 120), summary: stripControl(summary).slice(0, 300), items }
}

/** A folder name that holds plans: `PIANI`, `plans`, `planning`, `roadmap`. */
export const isPlanDir = (name: string) => /^(piani|plans?|planning|roadmap)$/i.test(name)

/** A file named like a plan: PIANO_X.md, piano-x.md, plan.md, implementation-plan.md, ROADMAP.md, TODO.md. */
export const isPlanFileName = (name: string) => /(^|[^a-z])(pian[oi]|plans?|planning|roadmap|todo)([^a-z]|$)/i.test(name.replace(/\.md$/i, ''))

/** Folders the plan walk never enters: hidden ones, and build, package and tool output. */
export const isSkippedDir = (name: string) =>
  name.startsWith('.') || /^(node_modules|bin|obj|dist|build|out|target|packages|vendor|venv|env|__pycache__|coverage|graphify-out|testresults)$/i.test(name)

export const MAX_SCAN_DIRS = 800
export const MAX_PLAN_FILES = 80

/** Phase numbers a sentence says are done: `F0-F5 implementate`, `realizzato F1–F8`, `fasi 1-4 implementate`. */
export function donePhases(text: string): Set<number> {
  const done = new Set<number>()
  const add = (a: string, b: string | undefined) => {
    const from = Number(a)
    const to = b === undefined ? from : Number(b)
    for (let n = from; n <= to && n - from < 40; n += 1) done.add(n)
  }
  const range = String.raw`(?:F|fas[ei]\s+|passi?\s+)(\d+)(?:\s*[-–]\s*F?(\d+))?`
  const word = String.raw`(?:implementat|realizzat|fatt|complet|conclus|chius)\w*`
  for (const m of text.matchAll(new RegExp(`${range}[^.;\\n]{0,30}?\\b${word}`, 'gi'))) add(m[1] ?? '0', m[2])
  for (const m of text.matchAll(new RegExp(`\\b${word}\\W{1,4}${range}`, 'gi'))) add(m[1] ?? '0', m[2])
  return done
}

/**
 * The steps of a `## Fasi` section written as a table or a numbered list, with no state of their own:
 * a phase is done when its row says ✅, when the plan's `Stato:` line names it as done, or when the plan
 * says it is closed (`Piano chiuso`).
 */
function phaseItems(lines: readonly string[], cut: (t: string) => string): PlanItem[] {
  const head = lines.slice(0, 12).join('\n')
  const isClosed = /piano\s+chiuso|\bplan\s+closed\b/i.test(head)
  const stateText = lines.filter(l => /^\W*(stato|status)\b/i.test(l.trim())).join('\n')
  const done = donePhases(stateText)
  const items: PlanItem[] = []
  let inPhases = false
  let n = 0
  for (const l of lines) {
    const h = /^(#{2,3})\s+(.*)$/.exec(l)
    if (h) {
      inPhases = /^(\d+[.)]\s*)?(fasi|fasi di realizzazione|phases|passi|steps|milestones?)\b/i.test((h[2] ?? '').trim())
      continue
    }
    if (!inPhases || items.length >= MAX_PLAN_ITEMS) continue
    let text = ''
    let num: number | null = null
    if (/^\s*\|/.test(l)) {
      const cells = l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim())
      if (cells.every(c => /^:?-{2,}:?$/.test(c)) || /^(fase|passo|#|step|phase)$/i.test(cells[0] ?? '')) continue
      text = cells.slice(0, 2).join(' · ')
      const m = /^F?(\d+)\b/i.exec(cells[0] ?? '')
      num = m ? Number(m[1]) : null
    } else {
      const m = /^(\d+)[.)]\s+(.*)$/.exec(l)
      if (!m) continue
      num = Number(m[1])
      text = m[2] ?? ''
    }
    const status: PlanItem['status'] = isClosed || /✅/.test(text) || (num !== null && done.has(num)) ? 'done' : stepStatus(text) === 'doing' ? 'doing' : 'todo'
    items.push({ text: cut(text.replace(/✅/g, '')), status })
    n += 1
  }
  return n > 0 ? items : []
}

/**
 * A TODO file: every top-level item of its sections is an open task, but those that say they are already
 * done (`Corretto il 29/11`, `Fatto`, `Risolto`).
 */
function todoItems(lines: readonly string[], cut: (t: string) => string, title: string): PlanItem[] {
  if (!/\btodo\b|attivit[àa] aperte|da fare/i.test(title)) return []
  const items: PlanItem[] = []
  let inSection = false
  for (const l of lines) {
    if (/^#{2,4}\s/.test(l)) {
      inSection = true
      continue
    }
    const m = /^[-*+]\s+(.*)$/.exec(l)
    if (!m || !inSection || items.length >= MAX_PLAN_ITEMS) continue
    const body = m[1] ?? ''
    const bold = /^\*\*(.+?)\*\*/.exec(body)
    const text = bold?.[1] ?? body.split(/[:(]/)[0] ?? body
    const status: PlanItem['status'] = /^\W*(corrett|fatt[oaie]\b|risolt|chius[oaie]\b|completat)/i.test(body) ? 'done' : 'todo'
    items.push({ text: cut(text).slice(0, 120), status })
  }
  return items
}

/** Done of total, and the percentage; null percentage when there is nothing to count. */
export function planProgress(items: readonly PlanItem[]): { done: number; total: number; pct: number | null } {
  const total = items.length
  const done = items.filter(i => i.status === 'done').length
  return { done, total, pct: total > 0 ? Math.round((done / total) * 100) : null }
}

/** Plan-file names a transcript names: `.../plans/<name>.md`, any separator. */
export function planNamesIn(text: string): string[] {
  const out = new Set<string>()
  for (const m of text.matchAll(/plans(?:\\\\|\\|\/)+([\w.-]{1,120}\.md)/g)) if (m[1]) out.add(m[1])
  return [...out]
}

// ---------------------------------------------------------------- explorer

export const MAX_EXPLORE_ENTRIES = 2000
export const MAX_TOUCHED = 20

/** A file the explorer never opens by itself: a program, a script or a shortcut. It shows it in the folder. */
export const isRunnableFile = (name: string) =>
  /\.(exe|com|bat|cmd|ps1|psm1|vbs|vbe|js|jse|wsf|wsh|msi|msp|scr|pif|lnk|url|reg|hta|jar|cpl|appx|msix|application|gadget|sh)$/i.test(name)

/** A path under the project, as `a/b/c`: no leading or trailing slash, no `.` or `..` step. Null when it leaves the root. */
export function cleanRel(rel: string): string | null {
  const parts: string[] = []
  for (const p of rel.replace(/\\/g, '/').split('/')) {
    if (p === '' || p === '.') continue
    if (p === '..' || /[\0-\x1f<>:"|?*]/.test(p)) return null
    parts.push(p)
  }
  return parts.join('/')
}

/** The folder above `rel`, '' at the root. */
export const parentRel = (rel: string) => rel.split('/').slice(0, -1).join('/')

/** Folders first, then files, each by name as a person sorts them. */
export function sortEntries<T extends { name: string; kind: string }>(entries: readonly T[]): T[] {
  return [...entries]
    .filter(e => e.kind === 'dir' || e.kind === 'file')
    .sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name, 'it', { numeric: true, sensitivity: 'base' }) : a.kind === 'dir' ? -1 : 1))
}

/** A row of the explorer's tree: an entry under the project, indented by its depth. */
export type TreeEntry = { rel: string; name: string; kind: string; size: number; depth: number; open: boolean }

/** The open folders as stored: clean paths under the project, each once, at most 200. */
export function cleanOpen(v: unknown): string[] {
  if (!Array.isArray(v)) return []
  const out = new Set<string>()
  for (const x of v) {
    const rel = typeof x === 'string' ? cleanRel(x) : null
    if (rel) out.add(rel)
  }
  return [...out].slice(0, 200)
}

/**
 * The project as a tree of rows: each open folder's entries right under it, one step deeper.
 * The open folders are listed together; one whose parent is closed is not listed. `rootOk` is false
 * when the root itself could not be read; `total` counts the rows before the cut at `max`.
 */
export async function walkTree<T extends { name: string; kind: string; size: number }>(
  list: (rel: string) => Promise<readonly T[] | null>,
  open: readonly string[],
  max: number,
): Promise<{ rows: TreeEntry[]; total: number; rootOk: boolean }> {
  const isOpen = new Set(open)
  const shown = (rel: string) => {
    for (let p = parentRel(rel); p; p = parentRel(p)) if (!isOpen.has(p)) return false
    return true
  }
  const dirs = ['', ...open.filter(shown)]
  const lists = new Map<string, T[] | null>()
  await Promise.all(dirs.map(async rel => lists.set(rel, await list(rel).then(r => (r ? sortEntries(r) : null)).catch(() => null))))
  const rows: TreeEntry[] = []
  let total = 0
  const walk = (rel: string, depth: number) => {
    for (const x of lists.get(rel) ?? []) {
      const child = rel ? `${rel}/${x.name}` : x.name
      const opened = x.kind === 'dir' && isOpen.has(child)
      total++
      if (rows.length < max) rows.push({ rel: child, name: x.name, kind: x.kind, size: x.size, depth, open: opened })
      if (opened) walk(child, depth + 1)
    }
  }
  walk('', 0)
  return { rows, total, rootOk: lists.get('') !== null }
}

/** A folder opened if closed, closed if open; closing it closes the folders under it too. */
export function toggleOpen(open: readonly string[], rel: string): string[] {
  return open.includes(rel) ? open.filter(r => r !== rel && !r.startsWith(`${rel}/`)) : [...open, rel]
}

/**
 * ← and → on the tree: → opens a closed folder, or steps into an open one; ← closes an open folder,
 * or steps to the folder above. At the top level ← does nothing. Null for any other key.
 */
export function treeKey(rows: readonly TreeEntry[], sel: number, key: string): { sel?: number; toggle?: string } | null {
  if (key !== 'left' && key !== 'right') return null
  const x = rows[sel]
  if (!x) return {}
  if (key === 'right') {
    if (x.kind !== 'dir') return {}
    if (!x.open) return { toggle: x.rel }
    return (rows[sel + 1]?.depth ?? -1) > x.depth ? { sel: sel + 1 } : {}
  }
  if (x.kind === 'dir' && x.open) return { toggle: x.rel }
  if (x.depth === 0) return {}
  const up = parentRel(x.rel)
  const i = rows.findIndex(r => r.rel === up)
  return i >= 0 ? { sel: i } : {}
}

/** A file's extension as a short tag, `.md`, `.tsx`: lower case, at most 5 characters; '' when it has none. */
export function extTag(path: string): string {
  const name = path.replace(/\\/g, '/').split('/').pop() ?? ''
  const dot = name.lastIndexOf('.')
  if (dot <= 0 || dot === name.length - 1) return ''
  return `.${name.slice(dot + 1).toLowerCase()}`.slice(0, 5)
}

/** A size as people read it: 512 B, 12 KB, 3,4 MB. */
export function sizeParts(bytes: number): { num: string; unit: string } {
  if (bytes < 1024) return { num: String(bytes), unit: 'B' }
  if (bytes < 1024 * 1024) return { num: String(Math.round(bytes / 1024)), unit: 'KB' }
  if (bytes < 1024 * 1024 * 1024) return { num: (bytes / (1024 * 1024)).toFixed(1).replace('.', ','), unit: 'MB' }
  return { num: (bytes / (1024 * 1024 * 1024)).toFixed(1).replace('.', ','), unit: 'GB' }
}

export function fmtSize(bytes: number): string {
  const p = sizeParts(bytes)
  return `${p.num} ${p.unit}`
}

/** The path of a file under `root`, relative to it; null when it is not under it. */
export function relUnder(root: string, path: string): string | null {
  const norm = (p: string) => p.replace(/\\/g, '/').replace(/\/+$/, '')
  const r = norm(root).toLowerCase()
  const p = norm(path)
  if (!p.toLowerCase().startsWith(`${r}/`)) return null
  return cleanRel(p.slice(r.length + 1))
}

/** Where the explorer's list stands: the selected row and the first row shown. */
export type ExploreNav = { sel: number; top: number }

/** The selection kept inside the list, and the window moved the least that shows it. */
export function exploreWindow(nav: ExploreNav, n: number, rows: number): ExploreNav {
  if (n <= 0) return { sel: 0, top: 0 }
  const sel = Math.max(0, Math.min(n - 1, Math.trunc(nav.sel)))
  const r = Math.max(1, rows)
  let top = Math.max(0, Math.min(Math.max(0, n - r), Math.trunc(nav.top)))
  if (sel < top) top = sel
  if (sel >= top + r) top = sel - r + 1
  return { sel, top }
}

/** A move key on the list (up, down, pageup, pagedown, home, end); null for any other key. */
export function exploreMove(nav: ExploreNav, key: string, n: number, rows: number): ExploreNav | null {
  const page = Math.max(1, rows - 1)
  const to: Record<string, number> = {
    up: nav.sel - 1,
    down: nav.sel + 1,
    pageup: nav.sel - page,
    pagedown: nav.sel + page,
    home: 0,
    end: n - 1,
  }
  if (!(key in to)) return null
  return exploreWindow({ sel: to[key] ?? nav.sel, top: nav.top }, n, rows)
}

/** The list's window moved by `by` rows (the wheel), the selection kept in view. */
export function exploreScroll(nav: ExploreNav, by: number, n: number, rows: number): ExploreNav {
  const r = Math.max(1, rows)
  const top = Math.max(0, Math.min(Math.max(0, n - r), nav.top + by))
  const sel = Math.max(top, Math.min(top + r - 1, nav.sel))
  return exploreWindow({ sel, top }, n, r)
}

/** The scrollbar's thumb on a track of `rows` cells: its first cell and its length; null when all fits. */
export function scrollThumb(top: number, n: number, rows: number): { start: number; size: number } | null {
  if (n <= rows || rows <= 0) return null
  const size = Math.max(1, Math.round((rows * rows) / n))
  const start = Math.round((top * (rows - size)) / (n - rows))
  return { start: Math.max(0, Math.min(rows - size, start)), size }
}

/** The window's first row that a click on cell `cell` of a `rows`-cell scrollbar asks for: the top cell the list's start, the last its end. */
export function trackTop(cell: number, n: number, rows: number): number {
  if (n <= rows || rows <= 1) return 0
  const c = Math.max(0, Math.min(rows - 1, cell))
  return Math.round((c * (n - rows)) / (rows - 1))
}

/** A path the explorer may send to the Recycle Bin: under the project and not the project itself. */
export const isDeletableRel = (rel: string) => {
  const c = cleanRel(rel)
  return c !== null && c !== '' && c === rel.replace(/\\/g, '/').replace(/\/+$/, '')
}

// ---------------------------------------------------------------- background tasks

/** How many background tasks the box keeps: the running ones and the latest that ended. */
export const MAX_TASKS = 30

/** A task as stored, read leniently: null when it has no id. */
export const normalizeTask = (x: unknown): BgTask | null => {
  if (typeof x !== 'object' || x === null) return null
  const t = x as Partial<Record<keyof BgTask, unknown>>
  if (typeof t.id !== 'string' || !t.id) return null
  const kind = t.kind === 'monitor' || t.kind === 'workflow' ? t.kind : 'shell'
  return {
    id: t.id,
    kind,
    label: typeof t.label === 'string' ? t.label : '',
    startedAt: typeof t.startedAt === 'number' ? t.startedAt : 0,
    endedAt: typeof t.endedAt === 'number' ? t.endedAt : null,
    status: typeof t.status === 'string' && t.status ? t.status : 'running',
  }
}

/** A new task at the end; one with the same id replaced. Past the cap, the oldest ended ones go first. */
export const addTask = (list: readonly BgTask[], t: BgTask): BgTask[] => {
  const all = [...list.filter(x => x.id !== t.id), t]
  while (all.length > MAX_TASKS) {
    const i = all.findIndex(x => x.status !== 'running')
    all.splice(i < 0 ? 0 : i, 1)
  }
  return all
}

/** A task's end: its status and time, once; an unknown id or an ended task is left as it is. */
export const endTask = (list: readonly BgTask[], id: string, status: string, at: number): BgTask[] =>
  list.map(x => (x.id === id && x.status === 'running' ? { ...x, status: status || 'completed', endedAt: at } : x))

/**
 * The tasks a `<task-notification>` text reports on: each block's `<task-id>` and `<status>`. A
 * notification may carry several; text with none gives an empty list.
 */
export const taskNotices = (text: string): { id: string; status: string }[] => {
  const out: { id: string; status: string }[] = []
  for (const m of text.matchAll(/<task-notification>([\s\S]*?)(?:<\/task-notification>|$)/g)) {
    const body = m[1] ?? ''
    const id = /<task-id>\s*([^<\s]+)\s*<\/task-id>/.exec(body)?.[1]
    const status = /<status>\s*([^<]+?)\s*<\/status>/.exec(body)?.[1]
    if (id) out.push({ id, status: status ?? 'completed' })
  }
  return out
}

// ---------------------------------------------------------------- updates

/**
 * Where the mod was installed from: Claude Code's folder and the marketplace, read off the install path
 * (`<claude>/plugins/cache/<marketplace>/almods/<version>`). Null for a `--plugin-dir` load, which no
 * marketplace updates.
 */
export function installOf(root: string): { claudeDir: string; marketplace: string } | null {
  const m = /^(.*)[\\/]plugins[\\/]cache[\\/]([^\\/]+)[\\/]almods[\\/][^\\/]+[\\/]?$/.exec(root)
  return m && m[1] && m[2] ? { claudeDir: m[1].replace(/\\/g, '/'), marketplace: m[2] } : null
}

/** True when version a is later than b, by their numbered parts. */
export function isNewer(a: string, b: string): boolean {
  const pa = a.split('.').map(n => Number.parseInt(n, 10) || 0)
  const pb = b.split('.').map(n => Number.parseInt(n, 10) || 0)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (d !== 0) return d > 0
  }
  return false
}
