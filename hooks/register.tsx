import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderChildren } from 'claude-code'

import type { PlanInfo, PlanItem, TouchedFile } from '../types'
import type { AgentCard, Architect, BgTask, Bucket, Check, Gate, Layout, LogLine, Loop, Main, Preview, Roster, SavedSession, SoundPrefs, Turn, Usage, View } from '../types'
import type { ContextLimit } from './core'
import {
  DEFAULT_ARCHITECT,
  addCard,
  resumeCard,
  DEFAULT_GATE,
  DEFAULT_MAIN,
  DEFAULT_ROSTER,
  DEFAULT_TURN,
  DEFAULT_USAGE,
  DEFAULT_VIEW,
  EDIT_TOOLS,
  SCHEMA_VERSION,
  afterCall,
  applyStep,
  bucketOf,
  cellWidth,
  shortPath,
  projectPath,
  piecesThatFit,
  cardTitle,
  afterCompactHooked,
  afterCompactRead,
  afterFillRead,
  afterResponse,
  claimCompactRead,
  CLEAR_ICON,
  COMPACT_ICON,
  compactCount,
  compactMark,
  compactHint,
  contextFill,
  faultKey,
  forgetCompactRead,
  consultTimeline,
  describeInput,
  redact,
  stripControl,
  endConsult,
  fitLegend,
  fmtClock,
  fmtDuration,
  fmtTimer,
  fmtUsd,
  plural,
  gateSummary,
  gauge,
  isAdvising,
  isLoopActive,
  kTokens,
  tok1,
  tokShort,
  lanes,
  laneTop,
  laneScroll,
  cardsFit,
  limitOf,
  fmtResetIn,
  fmtSpeed,
  listOf,

  marksIn,
  momentOf,
  normalize,
  normalizeCard,
  normalizeGate,
  normalizeLog,
  noteTool,
  PALETTES,
  SVG_COLORS,
  parseConfig,
  prettyModel,
  promptLine,
  handbackOf,
  adviceLine,
  receiptOf,
  recordCheck,
  settleCheck,
  shorten,
  startConsult,
  stepSpeed,
  stepLoop,
  BUCKET_IT,
  CTX_ICON,
  TIME_ICON,
  MOMENT_IT,
  STATUS_IT,
  WHO_GATE,
  WHO_MAIN,
  WHO_YOU,
  limitIcon,
  pctColor,
  CACHE_ICON,
  TTL_MS,
  fmtResetAt,
  meterModel,
  resolveTtl,
  statusIt,
  MAX_SESSIONS,
  fmtWhen,
  sessionTitle,
  ICON_5H,
  ICON_7D,
  DEFAULT_SOUNDS,
  SOUND_DIR,
  SOUND_KEYS,
  SOUND_LABEL,
  isSoundFile,
  normalizeSounds,
  normalizeLimit,
  stepLimit,
  shouldCompactEarly,
  DEFAULT_LIMIT,
  LIMIT_MIN,
  LIMIT_MAX,
  soundName,
  stepSound,
  PREVIEW_HINT,
  addPreview,
  asksPreview,
  isPreviewUrl,
  isPublishTool,
  previewUrlIn,
  MAX_PLANS,
  MAX_PLAN_ITEMS,
  parseTaskFile,
  planFromMarkdown,
  planNamesIn,
  planProgress,
  todosToItems,
  isPlanDir,
  isPlanFileName,
  isSkippedDir,
  MAX_PLAN_FILES,
  MAX_SCAN_DIRS,
  MAX_EXPLORE_ENTRIES,
  exploreMove,
  exploreScroll,
  exploreWindow,
  scrollThumb,
  trackTop,
  shareRows,
  windowTop,
  isDeletableRel,
  MAX_TOUCHED,
  cleanOpen,
  sizeParts,
  isRunnableFile,
  relUnder,
  extTag,
  addTask,
  endTask,
  normalizeTask,
  taskNotices,
  toggleOpen,
  treeKey,
  walkTree,
  installOf,
  isNewer,
} from './core'
import type { TreeEntry } from './core'
import type { MeterInput } from './core'
import type { Config, Panel, SoundKey } from './core'

const PANE = 'almods'
const TITLE = 'ALMods'


// ---------------------------------------------------------------- state

const meta = atom({ plugin: 'almods', key: 'meta' } as const, { schemaVersion: SCHEMA_VERSION })
const main = atom({ plugin: 'almods', key: 'main' } as const, DEFAULT_MAIN)
const usage = atom({ plugin: 'almods', key: 'usage' } as const, DEFAULT_USAGE)
const architect = atom({ plugin: 'almods', key: 'architect' } as const, DEFAULT_ARCHITECT)
const gate = atom({ plugin: 'almods', key: 'gate' } as const, DEFAULT_GATE)
const agents = atom({ plugin: 'almods', key: 'agents' } as const, [])
const loops = atom({ plugin: 'almods', key: 'loops' } as const, [])
const bgTasks = atom({ plugin: 'almods', key: 'bgTasks' } as const, [])
const log = atom({ plugin: 'almods', key: 'log' } as const, [])
const turn = atom({ plugin: 'almods', key: 'turn' } as const, DEFAULT_TURN)
const receipt = atom({ plugin: 'almods', key: 'receipt' } as const, null)
const view = atom({ plugin: 'almods', key: 'view' } as const, DEFAULT_VIEW)
const roster = atom({ plugin: 'almods', key: 'roster' } as const, DEFAULT_ROSTER)
const sessions = atom({ plugin: 'almods', key: 'sessions' } as const, [])
const sounds = atom({ plugin: 'almods', key: 'sounds' } as const, DEFAULT_SOUNDS)
const soundFiles = atom({ plugin: 'almods', key: 'soundFiles' } as const, [])
const previews = atom({ plugin: 'almods', key: 'previews' } as const, [])
const previewAuto = atom({ plugin: 'almods', key: 'previewAuto' } as const, false)
const ctxLimit = atom({ plugin: 'almods', key: 'ctxLimit' } as const, DEFAULT_LIMIT)
const plans = atom({ plugin: 'almods', key: 'plans' } as const, [])
const touched = atom({ plugin: 'almods', key: 'touched' } as const, [])
const updates = atom({ plugin: 'almods', key: 'updates' } as const, { minutes: 30, status: '' })

type ServerBlock = { type: string; id?: string; name?: string; tool_use_id?: string }

// Every read goes through these, so a value saved under an older shape still reads.
async function getMain($: EngineInterface): Promise<Main> {
  return normalize(DEFAULT_MAIN, await read($, main))
}
async function getUsage($: EngineInterface): Promise<Usage> {
  return normalize(DEFAULT_USAGE, await read($, usage))
}
async function getArchitect($: EngineInterface): Promise<Architect> {
  const a = normalize(DEFAULT_ARCHITECT, await read($, architect))
  return { ...a, consults: listOf(a.consults), ids: listOf(a.ids), seen: listOf(a.seen) }
}
async function getGate($: EngineInterface): Promise<Gate> {
  return normalizeGate(await read($, gate))
}
async function getCards($: EngineInterface): Promise<AgentCard[]> {
  return listOf<unknown>(await read($, agents)).map(normalizeCard)
}
async function getLoops($: EngineInterface): Promise<Loop[]> {
  return listOf<Loop>(await read($, loops))
}
async function getTasks($: EngineInterface): Promise<BgTask[]> {
  return listOf<unknown>(await read($, bgTasks))
    .map(normalizeTask)
    .filter((t): t is BgTask => t !== null)
}
/** A background task's end, heard from a notification or a stop: its row turns from running to how it ended. */
async function noteTaskEnd($: EngineInterface, id: string, status: string) {
  const list = await getTasks($)
  if (!list.some(t => t.id === id && t.status === 'running')) return
  const at = await $.clock.now()
  await update($, bgTasks, x => endTask(listOf<unknown>(x).map(normalizeTask).filter((t): t is BgTask => t !== null), id, status, at))
}
/** A main-conversation call that left work running in the background, or stopped some. */
async function noteTaskCall($: EngineInterface, tool: string, input: Record<string, unknown>, result: unknown) {
  const r = (typeof result === 'object' && result !== null ? result : {}) as Record<string, unknown>
  const str = (v: unknown) => (typeof v === 'string' ? v : '')
  if (tool === 'TaskStop' || tool === 'KillShell') {
    const id = str(input.task_id) || str(input.shell_id)
    if (id) await noteTaskEnd($, id, 'killed')
    return
  }
  const found: Omit<BgTask, 'startedAt' | 'endedAt' | 'status'> | null =
    (tool === 'Bash' || tool === 'PowerShell') && str(r.backgroundTaskId)
      ? { id: str(r.backgroundTaskId), kind: 'shell', label: str(input.description) || str(input.command) }
      : tool === 'Monitor' && str(r.taskId)
        ? { id: str(r.taskId), kind: 'monitor', label: str(input.description) || str(input.command) }
        : tool === 'Workflow' && str(r.taskId)
          ? { id: str(r.taskId), kind: 'workflow', label: str(r.workflowName) || str(input.name) || 'workflow' }
          : null
  if (!found) return
  const at = await $.clock.now()
  const task: BgTask = { ...found, label: shorten(stripControl(redact(found.label)).replace(/\s+/g, ' ').trim(), 200), startedAt: at, endedAt: null, status: 'running' }
  await update($, bgTasks, x => addTask(listOf<unknown>(x).map(normalizeTask).filter((t): t is BgTask => t !== null), task))
}
async function getLog($: EngineInterface): Promise<LogLine[]> {
  return normalizeLog(await read($, log))
}
async function getTurn($: EngineInterface): Promise<Turn> {
  return normalize(DEFAULT_TURN, await read($, turn))
}
async function getView($: EngineInterface): Promise<View> {
  return normalize(DEFAULT_VIEW, await read($, view))
}
async function getRoster($: EngineInterface): Promise<Roster> {
  const r = normalize(DEFAULT_ROSTER, await read($, roster))
  return { architectTypes: listOf(r.architectTypes) }
}

/** A stored shape older than this build's: drop what cannot be read, keep the rest. */
async function migrate($: EngineInterface) {
  const m = await read($, meta)
  if ((m?.schemaVersion ?? 0) >= SCHEMA_VERSION) return
  await update($, log, list => normalizeLog(list))
  await update($, agents, list => listOf<unknown>(list).map(normalizeCard))
  await update($, gate, g => normalizeGate(g))
  await update($, meta, () => ({ schemaVersion: SCHEMA_VERSION }))
}

async function say($: EngineInterface, who: string, text: string, kind: LogLine['kind'] = 'info', agentId: string | null = null) {
  const line: LogLine = { at: await $.clock.now(), who, text, kind, agentId }
  await update($, log, list => [...normalizeLog(list), line].slice(-60))
}

async function refreshStatus($: EngineInterface, cfg: Config) {
  if (!cfg.statusLine) return $.ui.status(undefined)
  const [u, a, g, cards] = await Promise.all([getUsage($), getArchitect($), getGate($), getCards($)])
  const running = cards.filter(c => c.status === 'running').length
  const s = gateSummary(g)
  const ctxFill = contextFill(u)
  const parts = [
    ctxFill.pct !== null ? `${CTX_ICON} ${Math.round(ctxFill.pct)}%` : null,
    cards.length > 0 ? `agenti ${running}/${cards.length}` : null,
    a.consults.length > 0 || a.ids.length > 0 ? `${cfg.architectLabel.toLowerCase()} ${isAdvising(a) ? 'in consulto' : a.consults.length}` : null,
    s.deny > 0 ? `negati ${s.deny}` : null,
  ]
  // Only fields with something to say; with none, no status entry at all.
  const shown = parts.filter(Boolean)
  $.ui.status(shown.length > 0 ? shown.join(' · ') : undefined)
}

async function whoIs($: EngineInterface, agentId: string | undefined) {
  if (!agentId) return WHO_MAIN
  const card = (await getCards($)).find(c => c.id === agentId)
  return card ? shorten(cardTitle(card), 14) : 'agente'
}

async function consultStarted($: EngineInterface, cfg: Config, id: string, via: string) {
  const t = await getTurn($)
  const moment = momentOf(t)
  const at = await $.clock.now()
  await update($, architect, a => startConsult(normalize(DEFAULT_ARCHITECT, a), { id, at, moment, via }))
  if (moment === 'before done') await update($, turn, x => ({ ...normalize(DEFAULT_TURN, x), isReviewing: true }))
  await say($, cfg.architectLabel.toLowerCase(), cfg.moments ? `${MOMENT_IT[moment]} · ${via}` : `consultato · ${via}`, 'consult')
  await refreshStatus($, cfg)
}

async function consultEnded($: EngineInterface, cfg: Config, advice: string | null, id?: string) {
  const at = await $.clock.now()
  const first = advice ? (redact(advice).split('\n').find(l => l.trim()) ?? null) : null
  const text = first ? shorten(first.replace(/^[#>*\s-]+/, ''), 160) : null
  await update($, architect, a => endConsult(normalize(DEFAULT_ARCHITECT, a), at, text, id))
  await update($, turn, t => ({ ...normalize(DEFAULT_TURN, t), isReviewing: false }))
  await say($, cfg.architectLabel.toLowerCase(), text ? `consiglio: ${shorten(text, 60)}` : 'consiglio ricevuto', 'consult')
  await refreshStatus($, cfg)
}

async function noteAdvice($: EngineInterface, cfg: Config, advice: string) {
  await update($, architect, x => ({ ...normalize(DEFAULT_ARCHITECT, x), lastAdvice: advice }))
  await say($, cfg.architectLabel.toLowerCase(), `consiglio: ${shorten(advice, 60)}`, 'consult')
}

async function isArchitectType($: EngineInterface, cfg: Config, type: string) {
  return cfg.architect.test(type) || (await getRoster($)).architectTypes.includes(type)
}

async function openPane($: EngineInterface, cfg: Config) {
  // columns apply when docked beside the transcript, rows when seated inline above the prompt.
  return $.ui.open({ id: PANE, title: TITLE, columns: cfg.paneColumns, rows: 8 })
}

/** Whether the pane is open now, seated or waiting for room. */
async function isPaneOpen($: EngineInterface) {
  return (await $.ui.panes().catch(() => [])).some(p => p.id === PANE)
}

async function resetAll($: EngineInterface) {
  await update($, main, m => ({ ...DEFAULT_MAIN, model: normalize(DEFAULT_MAIN, m).model, mode: normalize(DEFAULT_MAIN, m).mode }))
  await update($, architect, () => DEFAULT_ARCHITECT)
  await update($, gate, () => DEFAULT_GATE)
  await update($, agents, () => [])
  await update($, loops, () => [])
  await update($, log, () => [])
  await update($, turn, () => DEFAULT_TURN)
  await update($, receipt, () => null)
  await update($, view, () => DEFAULT_VIEW)
  // The context gauge waits for the next measurement rather than showing the pre-clear fill.
  await update($, usage, x => ({ ...normalize(DEFAULT_USAGE, x), pct: null, tokens: null, lastResponseAt: null }))
}

/**
 * Stores the compaction window for the model window `window`. A `summary` breakdown estimates locally
 * and sends no request; until the host gives one, the gauge stays on the model's window (afterCompactRead).
 */
async function readCompactWindow($: EngineInterface, window: number) {
  const r = await $.session.usage({ breakdown: 'summary' }).catch(() => null)
  await update($, usage, x => afterCompactRead(normalize(DEFAULT_USAGE, x), window, r?.context.breakdown))
}

/** The session's cost read fresh, not from the last measurement: the receipt subtracts two of these. */
async function costNow($: EngineInterface): Promise<number | null> {
  const u = await $.session.usage().catch(() => null)
  return u?.cost?.usd ?? null
}

async function getSessions($: EngineInterface): Promise<SavedSession[]> {
  return listOf<SavedSession>(await read($, sessions)).filter(x => x && typeof x.id === 'string')
}

/**
 * The project's saved sessions, newest first, this one left out: read from the transcripts Claude Code
 * keeps beside this session's own transcript. Each file is read at its start and its end only.
 */
async function refreshSessions($: EngineInterface) {
  const info = await $.session.info().catch(() => null)
  const path = info?.transcriptPath ?? ''
  const cut = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'))
  if (cut <= 0) return
  const dir = path.slice(0, cut)
  const current = path.slice(cut + 1)
  const entries = await $.fs.list(dir).catch(() => [])
  const files = entries
    .filter(f => f.kind === 'file' && f.name.endsWith('.jsonl') && f.size > 0 && f.name !== current)
    .sort((a, b) => b.mtimeMs - a.mtimeMs)
    .slice(0, MAX_SESSIONS)
  const list: SavedSession[] = []
  for (const f of files) {
    const file = `${dir}/${f.name}`
    const head = await $.fs.read(file, { offset: 0, length: 65_536 }).catch(() => '')
    const tail = f.size > 65_536 ? await $.fs.read(file, { offset: Math.max(65_536, f.size - 32_768), length: 32_768 }).catch(() => '') : ''
    const title = sessionTitle(String(head), String(tail))
    // A transcript with nothing the person said (a session opened and closed) is not worth resuming.
    if (title) list.push({ id: f.name.slice(0, -'.jsonl'.length), title, mtimeMs: f.mtimeMs })
  }
  await update($, sessions, () => list)
}

/** Resumes a saved session: what /resume does. Between turns only. */
async function resumeSession($: EngineInterface, id: string): Promise<string> {
  try {
    const r = await $.session.load({ id })
    return r.skip !== undefined ? `Ripresa annullata: ${r.skip}` : 'Sessione ripresa.'
  } catch (err) {
    return `Impossibile riprendere la sessione: ${err instanceof Error ? err.message : String(err)}`
  }
}

/** The prompt cache's lifetime, resolved as Claude Code does it; written only when it changes. */
// ---------------------------------------------------------------- sounds

/** Key of the sound settings in the mod's own store, which every session reads. */
const SOUNDS_KEY = 'suoni'

async function getSounds($: EngineInterface): Promise<SoundPrefs> {
  return normalizeSounds(await read($, sounds))
}

/** The stored settings into this session's state, where the pane reads them. */
async function loadSounds($: EngineInterface) {
  const stored = await $.store.get(SOUNDS_KEY).catch(() => undefined)
  await update($, sounds, () => normalizeSounds(stored))
}

/** One change to the settings: this session's state now, the store for every later session. */
async function changeSounds($: EngineInterface, change: (p: SoundPrefs) => SoundPrefs) {
  const next = change(await getSounds($))
  await update($, sounds, () => next)
  await $.store.set(SOUNDS_KEY, next).catch(() => undefined)
}

/** The `.wav` files of Windows' sounds folder, sorted; none elsewhere. */
async function refreshSoundFiles($: EngineInterface) {
  const entries = await $.fs.list(SOUND_DIR).catch(() => [])
  const files = entries
    .filter(f => f.kind === 'file' && isSoundFile(f.name))
    .map(f => f.name)
    .sort((a, b) => a.localeCompare(b))
  await update($, soundFiles, () => files)
}

/**
 * Plays a file of Windows' sounds folder through PowerShell: a Windows terminal has no player of its
 * own for `$.audio.play`. The path reaches PowerShell in a variable, never inside the command text.
 */
async function playSound($: EngineInterface, file: string) {
  if (!isSoundFile(file)) throw new Error(`nome di file non valido: ${file}`)
  const run = await $.process.run(
    ['powershell.exe', '-NoProfile', '-NonInteractive', '-Command', '(New-Object System.Media.SoundPlayer $env:ALMODS_WAV).PlaySync()'],
    { env: { ALMODS_WAV: `${SOUND_DIR}/${file}` }, timeoutMs: 15_000 },
  )
  if (run.exitCode !== 0) throw new Error(run.stderr.trim() || `uscita ${run.exitCode}`)
}

let lastCueAt = Number.NEGATIVE_INFINITY
/** Plays a cue if it is on, without holding the hook; a cue right after another (a permission prompt and its notification) is skipped. */
async function cue($: EngineInterface, key: SoundKey) {
  const p = await getSounds($)
  if (!p[key].on) return
  const now = await $.clock.now()
  if (now - lastCueAt < 3000) return
  lastCueAt = now
  void playSound($, p[key].file).catch(() => undefined)
}

// ---------------------------------------------------------------- version

/** The mod's own version, read once from its manifest; '' until read or where it states none. */
let pluginVersion = ''

async function readVersion($: EngineInterface) {
  if (pluginVersion) return pluginVersion
  const text = await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`).catch(() => '')
  try {
    const v = (JSON.parse(String(text)) as { version?: unknown }).version
    pluginVersion = typeof v === 'string' ? v : ''
  } catch {
    pluginVersion = ''
  }
  return pluginVersion
}

// ---------------------------------------------------------------- updates

/** Key of the update setting in the mod's own store: how often to check, and whether auto-update was set up. */
const UPDATE_KEY = 'aggiornamenti'
/** The intervals the setup page cycles through, in minutes; 0 is off. */
const UPDATE_STEPS = [0, 15, 30, 60] as const

async function setUpdateStatus($: EngineInterface, status: string) {
  await update($, updates, x => ({ minutes: x?.minutes ?? 30, status }))
}

/**
 * Once per install: turns Claude Code's own auto-update on for the mod's marketplace, so every session
 * starts on its latest version. An `autoUpdate` the person set (on or off) is left as it is.
 */
async function setupAutoUpdate($: EngineInterface, at: { claudeDir: string; marketplace: string }) {
  const stored = (await $.store.get(UPDATE_KEY).catch(() => undefined)) as { autoInit?: unknown } | undefined
  if (stored && stored.autoInit === true) return
  const settingsPath = `${at.claudeDir}/settings.json`
  const knownPath = `${at.claudeDir}/plugins/known_marketplaces.json`
  try {
    const known = JSON.parse(String(await $.fs.read(knownPath))) as Record<string, { source?: unknown; autoUpdate?: unknown }>
    const entry = known[at.marketplace]
    if (!entry) return
    const settings = (await $.fs.exists(settingsPath)) ? (JSON.parse(String(await $.fs.read(settingsPath))) as Record<string, unknown>) : {}
    const extra = (settings.extraKnownMarketplaces ?? {}) as Record<string, { source?: unknown; autoUpdate?: unknown }>
    const declared = extra[at.marketplace]
    if (declared?.autoUpdate === undefined) {
      extra[at.marketplace] = { ...(declared ?? { source: entry.source }), autoUpdate: true }
      settings.extraKnownMarketplaces = extra
      await $.fs.write(settingsPath, `${JSON.stringify(settings, null, 2)}\n`)
    }
    if (entry.autoUpdate === undefined) {
      entry.autoUpdate = declared?.autoUpdate ?? true
      await $.fs.write(knownPath, `${JSON.stringify(known, null, 2)}\n`)
    }
    await $.store.set(UPDATE_KEY, { ...(stored ?? {}), autoInit: true }).catch(() => undefined)
    if (declared?.autoUpdate === undefined) $.ui.toast(`ALMods: aggiornamento automatico attivato per il marketplace ${at.marketplace}`)
  } catch (err) {
    $.ui.log(`almods: aggiornamento automatico non impostato: ${err instanceof Error ? err.message : String(err)}`, { to: 'debug' })
  }
}

let updateTimer: { cancel: () => void } | null = null
let checking = false

/**
 * One check: refreshes the marketplace, and when it holds a later version installs it and reloads the
 * plugins (queued by Claude Code until the session is idle).
 */
async function checkUpdate($: EngineInterface, at: { claudeDir: string; marketplace: string }) {
  if (checking) return
  checking = true
  try {
    const now = new Date(await $.clock.now()).toTimeString().slice(0, 5)
    const mk = await $.process.run(['claude', 'plugin', 'marketplace', 'update', at.marketplace], { timeoutMs: 120_000 })
    if (mk.exitCode !== 0) {
      await setUpdateStatus($, `${now} marketplace non aggiornato: ${(mk.stderr || mk.stdout).trim().split('\n')[0] ?? ''}`)
      return
    }
    const text = await $.fs.read(`${at.claudeDir}/plugins/marketplaces/${at.marketplace}/.claude-plugin/plugin.json`).catch(() => '')
    let latest = ''
    try {
      const v = (JSON.parse(String(text)) as { version?: unknown }).version
      latest = typeof v === 'string' ? v : ''
    } catch {
      latest = ''
    }
    const mine = await readVersion($)
    if (!latest || !mine || !isNewer(latest, mine)) {
      await setUpdateStatus($, `${now} nessun aggiornamento (v${mine || '?'})`)
      return
    }
    const up = await $.process.run(['claude', 'plugin', 'update', `almods@${at.marketplace}`], { timeoutMs: 180_000 })
    if (up.exitCode !== 0) {
      await setUpdateStatus($, `${now} v${latest} non installata: ${(up.stderr || up.stdout).trim().split('\n')[0] ?? ''}`)
      $.ui.toast(`ALMods v${latest} non installata`)
      return
    }
    await setUpdateStatus($, `${now} v${latest} installata, ricarico i plugin`)
    $.ui.toast(`ALMods v${latest} installata: ricarico i plugin appena la sessione è ferma`)
    await $.command.run({ command: 'reload-plugins' }).catch((err: unknown) =>
      $.ui.toast(`Ricarica non riuscita, usa /reload-plugins: ${err instanceof Error ? err.message : String(err)}`),
    )
  } catch (err) {
    await setUpdateStatus($, `controllo non riuscito: ${err instanceof Error ? err.message : String(err)}`).catch(() => undefined)
  } finally {
    checking = false
  }
}

/** (Re)starts the periodic check at the stored interval; off, or not installed from a marketplace, it stops. */
async function startUpdates($: EngineInterface) {
  updateTimer?.cancel()
  updateTimer = null
  const at = installOf($.plugin.root)
  const stored = (await $.store.get(UPDATE_KEY).catch(() => undefined)) as { minutes?: unknown } | undefined
  const minutes = typeof stored?.minutes === 'number' && (UPDATE_STEPS as readonly number[]).includes(stored.minutes) ? stored.minutes : 30
  await update($, updates, x => ({ minutes, status: x?.status ?? '' }))
  if (!at || minutes === 0) return
  updateTimer = $.clock.every(minutes * 60_000, () => void checkUpdate($, at))
}

async function stepUpdates($: EngineInterface, dir: 1 | -1) {
  const cur = (await read($, updates))?.minutes ?? 30
  const i = Math.max(0, (UPDATE_STEPS as readonly number[]).indexOf(cur))
  const minutes = UPDATE_STEPS[(i + dir + UPDATE_STEPS.length) % UPDATE_STEPS.length]!
  const stored = (await $.store.get(UPDATE_KEY).catch(() => undefined)) as Record<string, unknown> | undefined
  await $.store.set(UPDATE_KEY, { ...(stored ?? {}), minutes }).catch(() => undefined)
  await startUpdates($)
}

// ---------------------------------------------------------------- panels shown

/** Key of the sessions and log boxes' on/off choice in the mod's own store, which every session reads. */
const PANELS_KEY = 'pannelli'

/** The stored choice into this session's view: a box switched off stays off in the next session. */
async function loadPanels($: EngineInterface) {
  const stored = await $.store.get(PANELS_KEY).catch(() => undefined)
  const p = typeof stored === 'object' && stored !== null ? (stored as { hideSessions?: unknown; hideLog?: unknown; hideAgents?: unknown; hideTasks?: unknown; gate?: unknown }) : {}
  await update($, view, x => ({ ...normalize(DEFAULT_VIEW, x), hideSessions: p.hideSessions === true, hideLog: p.hideLog === true, hideAgents: p.hideAgents === true, hideTasks: p.hideTasks === true, gateShown: gateList(p.gate) }))
}

/** The permissions families shown as boxes, as stored: known ones only, each once, in their own order. */
const gateList = (x: unknown): Bucket[] => (['file', 'shell', 'other'] as const).filter(b => Array.isArray(x) && x.includes(b))

/** The panels' choice as the store keeps it. */
const panelsStored = (v: View) => ({ hideSessions: v.hideSessions === true, hideLog: v.hideLog === true, hideAgents: v.hideAgents === true, hideTasks: v.hideTasks === true, gate: gateList(v.gateShown) })

/** Shows or hides one permissions family's box: this session's view now, the store for every later session. */
async function toggleGate($: EngineInterface, b: Bucket) {
  let next = normalize(DEFAULT_VIEW, undefined)
  await update($, view, x => {
    const y = normalize(DEFAULT_VIEW, x)
    const shown = gateList(y.gateShown)
    next = { ...y, gateShown: shown.includes(b) ? shown.filter(k => k !== b) : gateList([...shown, b]) }
    return next
  })
  await $.store.set(PANELS_KEY, panelsStored(next)).catch(() => undefined)
}

/** Switches one box: this session's view now, the store for every later session. */
async function togglePanel($: EngineInterface, which: 'hideSessions' | 'hideLog' | 'hideAgents' | 'hideTasks') {
  let next = normalize(DEFAULT_VIEW, undefined)
  await update($, view, x => {
    const y = normalize(DEFAULT_VIEW, x)
    next = { ...y, [which]: !y[which] }
    return next
  })
  await $.store.set(PANELS_KEY, panelsStored(next)).catch(() => undefined)
}

// ---------------------------------------------------------------- early compaction

/** Key of the early-compaction setting in the mod's own store, which every session reads. */
const LIMIT_KEY = 'contesto'

async function getLimit($: EngineInterface): Promise<ContextLimit> {
  return normalizeLimit(await read($, ctxLimit))
}

async function loadLimit($: EngineInterface) {
  const stored = await $.store.get(LIMIT_KEY).catch(() => undefined)
  await update($, ctxLimit, () => normalizeLimit(stored))
}

/** One change to the setting: this session's state now, the store for every later session. */
async function changeLimit($: EngineInterface, change: (l: ContextLimit) => ContextLimit) {
  const next = normalizeLimit(change(await getLimit($)))
  await update($, ctxLimit, () => next)
  await $.store.set(LIMIT_KEY, next).catch(() => undefined)
}

/**
 * At the end of a main turn: compacts the chat when the setting is on and the context has passed its
 * threshold. It waits a moment so the turn is over (the engine refuses a compaction during one), and
 * gives up if another turn has started meanwhile.
 */
async function compactIfOver($: EngineInterface) {
  const [limit, u] = await Promise.all([getLimit($), read($, usage)])
  const us = normalize(DEFAULT_USAGE, u)
  const pct = contextFill(us).pct
  if (!shouldCompactEarly(limit, pct, us.lastCompactAt, us.lastResponseAt)) return
  await $.clock.sleep(300)
  if (normalize(DEFAULT_MAIN, await read($, main)).isRunning) return
  await say($, WHO_MAIN, `compattazione anticipata · contesto ${Math.round(pct ?? 0)}% ≥ ${limit.pct}%`)
  try {
    const r = await $.session.compact()
    if (r.skip) $.ui.toast(`Compattazione anticipata non eseguita: ${r.skip}`)
  } catch (err) {
    $.ui.toast(`Compattazione anticipata non riuscita: ${err instanceof Error ? err.message : String(err)}`)
  }
}

// ---------------------------------------------------------------- previews (artifacts)

/** Key of the auto-open choice in the mod's own store. */
const PREVIEW_AUTO_KEY = 'anteprime.auto'

async function getPreviews($: EngineInterface): Promise<Preview[]> {
  return listOf<Preview>(await read($, previews)).filter(x => x && isPreviewUrl(x.url))
}

async function setPreviewAuto($: EngineInterface, on: boolean) {
  await update($, previewAuto, () => on)
  await $.store.set(PREVIEW_AUTO_KEY, on).catch(() => undefined)
}

/** Opens a claude.ai link in the default browser; the link reaches PowerShell in a variable. */
async function openUrl($: EngineInterface, url: string) {
  if (!isPreviewUrl(url)) throw new Error('link non valido')
  const run = await $.process.run(['powershell.exe', '-NoProfile', '-NonInteractive', '-Command', 'Start-Process $env:ALMODS_URL'], {
    env: { ALMODS_URL: url },
    timeoutMs: 15_000,
  })
  if (run.exitCode !== 0) throw new Error(run.stderr.trim() || `uscita ${run.exitCode}`)
}

/**
 * Compacts the conversation now, as `/compact` does, ahead of the automatic threshold. The engine refuses it
 * while a turn runs; the press says so rather than failing quietly.
 */
async function compactNow($: EngineInterface, isRunning: boolean) {
  if (isRunning) {
    $.ui.toast('Compattazione possibile solo tra un turno e l’altro: aspetta che il modello finisca.')
    return
  }
  $.ui.toast('Compattazione della chat in corso…')
  try {
    const r = await $.session.compact()
    $.ui.toast(r.skip ? `Compattazione non eseguita: ${r.skip}` : 'Chat compattata.')
  } catch (err) {
    $.ui.toast(`Compattazione non riuscita: ${err instanceof Error ? err.message : String(err)}`)
  }
}

/**
 * Starts a new conversation, as `/clear` does; the old one stays in `/resume`. Between turns only, like
 * compacting: while the model works the press says so rather than queueing a clear behind the turn.
 */
async function clearNow($: EngineInterface, isRunning: boolean) {
  if (isRunning) {
    $.ui.toast('Pulizia possibile solo tra un turno e l’altro: aspetta che il modello finisca.')
    return
  }
  try {
    await $.command.run({ command: 'clear' })
  } catch (err) {
    $.ui.toast(`Pulizia non riuscita, usa /clear: ${err instanceof Error ? err.message : String(err)}`)
  }
}

async function tryOpen($: EngineInterface, url: string) {
  try {
    await openUrl($, url)
  } catch (err) {
    $.ui.toast(`Link non aperto: ${err instanceof Error ? err.message : String(err)}`)
  }
}

// ---------------------------------------------------------------- plans

/** This session's TodoWrite list, which Claude Code keeps nowhere this mod reads. */
let sessionTodos: PlanItem[] = []

async function getPlans($: EngineInterface): Promise<PlanInfo[]> {
  return listOf<PlanInfo>(await read($, plans)).filter(x => x && typeof x.id === 'string')
}

const nameOf = (path: string) => path.slice(Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\')) + 1)
const dirOf = (path: string) => path.slice(0, Math.max(0, Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'))))

/**
 * The development plans of this project: the task lists the agent kept in its sessions here
 * (`~/.claude/tasks/<session>/`), the plan-mode files those sessions name (`~/.claude/plans/`), and this
 * session's TodoWrite list. The newest first.
 */
/**
 * The plan files of a project: a walk of its tree from the root, breadth first, that skips hidden folders
 * and build or package output, and stops at 6 levels, 800 folders or 80 files.
 */
async function findPlanFiles($: EngineInterface, root: string): Promise<{ rel: string; mtimeMs: number }[]> {
  const out: { rel: string; mtimeMs: number }[] = []
  const queue: { rel: string; depth: number; inPlanDir: boolean }[] = [{ rel: '', depth: 0, inPlanDir: false }]
  let visited = 0
  while (queue.length > 0 && visited < MAX_SCAN_DIRS && out.length < MAX_PLAN_FILES) {
    const dir = queue.shift()!
    visited += 1
    const entries = await $.fs.list(dir.rel ? `${root}/${dir.rel}` : root).catch(() => [])
    for (const e of entries) {
      const rel = dir.rel ? `${dir.rel}/${e.name}` : e.name
      if (e.kind === 'dir') {
        if (dir.depth < 6 && !isSkippedDir(e.name)) queue.push({ rel, depth: dir.depth + 1, inPlanDir: dir.inPlanDir || isPlanDir(e.name) })
      } else if (e.kind === 'file' && /\.md$/i.test(e.name) && (dir.inPlanDir || isPlanFileName(e.name))) {
        out.push({ rel, mtimeMs: e.mtimeMs })
        if (out.length >= MAX_PLAN_FILES) break
      }
    }
  }
  return out
}

async function refreshPlans($: EngineInterface) {
  const info = await $.session.info().catch(() => null)
  const transcript = info?.transcriptPath ?? ''
  const projectDir = dirOf(transcript)
  if (!projectDir) return
  const claudeDir = dirOf(dirOf(projectDir))
  const currentId = nameOf(transcript).replace(/\.jsonl$/, '')
  const sessionsHere = (await $.fs.list(projectDir).catch(() => []))
    .filter(f => f.kind === 'file' && f.name.endsWith('.jsonl'))
    .sort((a, b) => b.mtimeMs - a.mtimeMs)
  const ids = new Set(sessionsHere.map(f => f.name.slice(0, -'.jsonl'.length)))
  const titles = new Map((await getSessions($)).map(x => [x.id, x.title]))
  const found: PlanInfo[] = []

  // Task lists: one folder a session, one JSON file a task.
  const taskDirs = (await $.fs.list(`${claudeDir}/tasks`).catch(() => [])).filter(d => d.kind === 'dir' && ids.has(d.name))
  for (const d of taskDirs) {
    const files = (await $.fs.list(`${claudeDir}/tasks/${d.name}`).catch(() => []))
      .filter(f => f.kind === 'file' && f.name.endsWith('.json'))
      .sort((a, b) => Number.parseInt(a.name, 10) - Number.parseInt(b.name, 10))
      .slice(0, MAX_PLAN_ITEMS)
    const tasks = []
    let mtime = d.mtimeMs
    for (const f of files) {
      const t = parseTaskFile(String(await $.fs.read(`${claudeDir}/tasks/${d.name}/${f.name}`, { offset: 0, length: 65_536 }).catch(() => '')))
      if (t) tasks.push(t)
      mtime = Math.max(mtime, f.mtimeMs)
    }
    if (tasks.length === 0) continue
    found.push({
      id: `attivita:${d.name}`,
      kind: 'attivita',
      title: d.name === currentId ? 'questa sessione' : (titles.get(d.name) ?? tasks[0]?.item.text ?? 'lista di attività'),
      summary: tasks.find(t => t.item.status === 'doing')?.item.text ?? tasks[0]?.description.split('\n').find(l => l.trim()) ?? '',
      items: tasks.map(t => t.item),
      mtimeMs: mtime,
    })
  }

  // Plan-mode files that this project's recent sessions name.
  const named = new Set<string>()
  for (const f of sessionsHere.slice(0, 15)) {
    const file = `${projectDir}/${f.name}`
    const head = String(await $.fs.read(file, { offset: 0, length: 65_536 }).catch(() => ''))
    const tail = f.size > 65_536 ? String(await $.fs.read(file, { offset: Math.max(65_536, f.size - 262_144), length: 262_144 }).catch(() => '')) : ''
    for (const n of [...planNamesIn(head), ...planNamesIn(tail)]) named.add(n)
  }
  const planFiles = (await $.fs.list(`${claudeDir}/plans`).catch(() => [])).filter(f => f.kind === 'file' && named.has(f.name))
  for (const f of planFiles) {
    const plan = planFromMarkdown(String(await $.fs.read(`${claudeDir}/plans/${f.name}`, { offset: 0, length: 131_072 }).catch(() => '')))
    found.push({ id: `piano:${f.name}`, kind: 'piano', title: plan.title || f.name.replace(/\.md$/, ''), summary: plan.summary, items: plan.items, mtimeMs: f.mtimeMs })
  }

  // Plan files kept in the project itself, anywhere under its root: a .md file named like a plan
  // (PIANO_*, plan, roadmap, TODO…) or any .md file in a folder named like one (PIANI, plans…).
  const cwd = await $.session.cwd().catch(() => '')
  if (cwd) {
    const root = cwd.replace(/[\\/]+$/, '')
    for (const f of await findPlanFiles($, root)) {
      const plan = planFromMarkdown(String(await $.fs.read(`${root}/${f.rel}`, { offset: 0, length: 131_072 }).catch(() => '')))
      found.push({ id: `progetto:${f.rel}`, kind: 'piano', title: plan.title || nameOf(f.rel).replace(/\.md$/i, ''), summary: plan.summary, items: plan.items, mtimeMs: f.mtimeMs })
    }
  }

  if (sessionTodos.length > 0) {
    found.push({ id: 'todo:sessione', kind: 'attivita', title: 'questa sessione (todo)', summary: sessionTodos.find(t => t.status === 'doing')?.text ?? '', items: sessionTodos, mtimeMs: await $.clock.now() })
  }
  found.sort((a, b) => b.mtimeMs - a.mtimeMs)
  await update($, plans, () => found.slice(0, MAX_PLANS))
}

// ---------------------------------------------------------------- explorer

async function getTouched($: EngineInterface): Promise<TouchedFile[]> {
  return listOf<TouchedFile>(await read($, touched)).filter(x => x && typeof x.path === 'string')
}

/**
 * Opens a file or folder with its default program, through PowerShell; the path reaches it in a variable.
 * A program, script or shortcut is not run: Explorer opens on its folder with it selected.
 */
async function openPath($: EngineInterface, path: string, isDir: boolean) {
  const name = path.replace(/\\/g, '/').split('/').pop() ?? ''
  const reveal = !isDir && isRunnableFile(name)
  const command = reveal
    ? 'Start-Process explorer.exe -ArgumentList ("/select,`"" + $env:ALMODS_PATH + "`"")'
    : 'Invoke-Item -LiteralPath $env:ALMODS_PATH'
  const run = await $.process.run(['powershell.exe', '-NoProfile', '-NonInteractive', '-Command', command], {
    env: { ALMODS_PATH: path.replace(/\//g, '\\') },
    timeoutMs: 15_000,
  })
  if (run.exitCode !== 0) throw new Error(run.stderr.trim() || `uscita ${run.exitCode}`)
  return reveal
}

/**
 * Sends a file or folder under the project to the Recycle Bin, through PowerShell's VisualBasic FileSystem:
 * nothing is erased for good, and the path reaches it in a variable. The caller has had it confirmed.
 */
async function recyclePath($: EngineInterface, root: string, rel: string) {
  if (!root || !isDeletableRel(rel)) throw new Error('percorso fuori dal progetto')
  const command = [
    'Add-Type -AssemblyName Microsoft.VisualBasic',
    '$p = $env:ALMODS_PATH',
    "if (Test-Path -LiteralPath $p -PathType Container) { [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory($p, 'OnlyErrorDialogs', 'SendToRecycleBin', 'ThrowException') }",
    "elseif (Test-Path -LiteralPath $p -PathType Leaf) { [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($p, 'OnlyErrorDialogs', 'SendToRecycleBin', 'ThrowException') }",
    "else { throw 'non trovato' }",
  ].join('; ')
  const run = await $.process.run(['powershell.exe', '-NoProfile', '-NonInteractive', '-Command', command], {
    env: { ALMODS_PATH: `${root}/${rel}`.replace(/\//g, '\\') },
    timeoutMs: 120_000,
  })
  if (run.exitCode !== 0) throw new Error(run.stderr.trim().split(/\r?\n/)[0] || `uscita ${run.exitCode}`)
}

/** Recycles the path the explorer asked about, then clears the question; a toast says how it went. */
async function confirmRecycle($: EngineInterface, root: string, rel: string) {
  try {
    await recyclePath($, root, rel)
    $.ui.toast(`Spostato nel Cestino: ${rel}`)
  } catch (err) {
    $.ui.toast(`Non eliminato: ${err instanceof Error ? err.message : String(err)}`)
  }
  await update($, view, x => {
    const v = normalize(DEFAULT_VIEW, x)
    return { ...v, exploreConfirm: null, exploreOpen: cleanOpen(v.exploreOpen).filter(r => r !== rel && !r.startsWith(`${rel}/`)) }
  })
}

/**
 * What the explorer drew last, for the key and wheel hooks: they have 50 ms to answer, so they read this
 * rather than the folder again. Null while another page shows.
 */
type ExploreDrawn = { root: string; rows: number; entries: TreeEntry[]; sel: number; top: number; confirm: string | null }
let exploreDrawn: ExploreDrawn | null = null

/** What a drawn element holds, nulls and nested lists flattened out. */
const kidsOf = (n: unknown): unknown[] => {
  const el = n as { children?: unknown; props?: { children?: unknown } } | null
  const c = el?.children ?? el?.props?.children
  const out: unknown[] = []
  const walk = (x: unknown) => {
    if (Array.isArray(x)) x.forEach(walk)
    else if (x !== null && x !== undefined && x !== false && x !== '') out.push(x)
  }
  walk(c)
  return out
}
const textIn = (n: unknown): string => (typeof n === 'string' || typeof n === 'number' ? String(n) : kidsOf(n).map(textIn).join(''))

/** The columns an element takes on one row, as a terminal draws it: a text its width, a key its label or what it holds, a row its pieces and gaps. */
const drawnWidth = (n: unknown): number => {
  if (typeof n === 'string' || typeof n === 'number') return cellWidth(String(n))
  if (n === null || typeof n !== 'object') return 0
  const el = n as { type?: string; props?: Record<string, unknown> }
  const p = el.props ?? {}
  if (p.position === 'absolute' || p.display === 'none') return 0
  if (typeof p.width === 'number') return p.width
  if (el.type === 'Text') return cellWidth(textIn(el))
  const kids = kidsOf(el)
  if (el.type === 'Button') return kids.length ? kids.reduce<number>((t, k) => t + drawnWidth(k), 0) : cellWidth(String(p.label ?? ''))
  if (el.type !== 'Box') return 1
  const pad = 2 * ((typeof p.paddingX === 'number' ? p.paddingX : 0) + (p.borderStyle ? 1 : 0))
  if (p.flexDirection === 'column') return pad + kids.reduce<number>((t, k) => Math.max(t, drawnWidth(k)), 0)
  const gap = typeof p.columnGap === 'number' ? p.columnGap : typeof p.gap === 'number' ? p.gap : 0
  return pad + kids.reduce<number>((t, k) => t + drawnWidth(k), 0) + gap * Math.max(0, kids.length - 1)
}

/** An element without the spinner cells that stand still (a `…-cell` Box holding nothing) and the boxes they leave empty; null when nothing is left. */
const pruneIdle = (n: unknown): unknown => {
  if (n === null || typeof n !== 'object') return n
  const el = n as { type?: string; props?: Record<string, unknown>; children?: unknown }
  if (el.type !== 'Box') return n
  const kids = kidsOf(el)
  if (String(el.props?.key ?? '').endsWith('-cell') && kids.length === 0) return null
  const kept = kids.map(pruneIdle).filter(x => x !== null)
  if (kids.length > 0 && kept.length === 0) return null
  return kept.length === kids.length ? n : { ...el, children: kept }
}

/**
 * The rows an element takes laid out `w` columns wide, as a terminal draws it: a column adds its
 * children's rows, a row takes its tallest child's, a frame two more, a margin its own; a text that wraps
 * the rows its width needs, any other one row. Absolute and hidden boxes take none.
 */
const rowsOf = (n: unknown, w: number): number => {
  if (n === null || typeof n !== 'object') return 0
  const el = n as { type?: string; props?: Record<string, unknown> }
  const p = el.props ?? {}
  if (p.position === 'absolute' || p.display === 'none') return 0
  const num = (x: unknown) => (typeof x === 'number' ? x : 0)
  const margin = num(p.marginTop) + num(p.marginBottom) + 2 * num(p.marginY)
  if (el.type === 'Text') return p.wrap === 'wrap' ? Math.max(1, Math.ceil(cellWidth(textIn(el)) / Math.max(1, w))) : 1
  if (el.type !== 'Box') return (typeof p.height === 'number' ? p.height : 1) + margin
  const border = p.borderStyle ? 2 : 0
  const bw = typeof p.width === 'number' ? p.width : w
  const iw = Math.max(1, bw - border - 2 * (num(p.paddingX) + num(p.padding)))
  const kids = kidsOf(el)
  const gap = num(p.columnGap) || num(p.gap)
  const h =
    typeof p.height === 'number'
      ? p.height
      : p.flexDirection === 'column'
        ? kids.reduce<number>((t, k) => t + rowsOf(k, iw), 0)
        : p.flexWrap === 'wrap'
          ? kids.length === 0
            ? 0
            : Math.max(1, Math.ceil((kids.reduce<number>((t, k) => t + cellWidth(textIn(k)), 0) + gap * (kids.length - 1)) / iw))
          : kids.reduce<number>((t, k) => Math.max(t, rowsOf(k, iw)), 0)
  return h + border + 2 * (num(p.paddingY) + num(p.padding)) + margin
}

/** The agents' lanes as last drawn: how many there are and how many rows show. Null when no lane window is drawn. */
let agentsDrawn: { n: number; rows: number } | null = null
/** The session log as last drawn, newest on top: how many lines and how many rows show. Null when it is hidden. */
let logDrawn: { n: number; rows: number } | null = null
/**
 * The agent cards as last drawn, in order: keys 1-9 expand the card with that number. A card shows its #N on
 * its first row, so its description, the Button, carries no hotkey of its own. Empty when no cards are drawn.
 */
let cardsDrawn: string[] = []
/** The permissions families' keys: their Italian initials. */
const GATE_KEYS: Record<string, Bucket> = { f: 'file', s: 'shell', a: 'other' }
/** Whether the last drawing held the permissions table: its keys f, s and a then open a family. */
let gateDrawn = false

async function tryOpenPath($: EngineInterface, path: string, isDir: boolean) {
  try {
    if (await openPath($, path, isDir)) $.ui.toast('Programma o script: non lo avvio, lo mostro nella sua cartella.')
  } catch (err) {
    $.ui.toast(`Non aperto: ${err instanceof Error ? err.message : String(err)}`)
  }
}

async function refreshTtl($: EngineInterface) {
  // Each name spelled out: the engine lists the variables a module reads.
  const orNone = (v: string | null | undefined) => v ?? undefined
  const [force, fromEnv, enable1h] = await Promise.all([
    $.env.get('FORCE_PROMPT_CACHING_5M').catch(() => null),
    $.env.get('CLAUDE_CODE_PROMPT_CACHE_TTL').catch(() => null),
    $.env.get('ENABLE_PROMPT_CACHING_1H').catch(() => null),
  ])
  const settings = await $.settings.read().catch(() => ({}) as Record<string, unknown>)
  const u = await getUsage($)
  const ttl = resolveTtl({
    force: orNone(force),
    env: orNone(fromEnv),
    setting: (settings as Record<string, unknown>).promptCacheTtl,
    enable1h: orNone(enable1h),
    limits: u.limits,
  })
  if (u.ttl !== ttl) await update($, usage, x => ({ ...normalize(DEFAULT_USAGE, x), ttl }))
}

async function noteMode($: EngineInterface, mode: string | undefined) {
  if (mode) await update($, main, m => (normalize(DEFAULT_MAIN, m).mode === mode ? normalize(DEFAULT_MAIN, m) : { ...normalize(DEFAULT_MAIN, m), mode }))
}

// ---------------------------------------------------------------- hooks

export const register: Register = (on, options) => {
  const cfg = parseConfig(options)
  const C = PALETTES[cfg.palette]
  // tool.check carries no loop id; the tool.call around it does, keyed by the call's id.
  const callLoop = new Map<string, string | null>()

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'almods',
      description: 'ALMods, la dashboard live degli agenti: apri, chiudi, azzera o imposta il layout',
      argumentHint: '[apri|chiudi|azzera|setup|piani|esplora|sessioni|riprendi N|layout auto|compact|wide|mini]',
    })
    await migrate($)
    // A host without usage (headless, an SDK host, a session not yet bound) just starts without it.
    const u = await $.session.usage().catch(() => null)
    // A resumed session has a fill to draw already: its compaction window is read now, not at its first
    // measurement. Any other start forgets the last reading (the setting may have changed) for that one to read.
    const resumedWindow = u && u.context.tokens !== undefined && u.context.window > 0 ? u.context.window : 0
    if (u) {
      await update($, usage, x => ({
        ...normalize(DEFAULT_USAGE, x),
        pct: u.context.percent ?? null,
        tokens: u.context.tokens ?? null,
        window: u.context.window,
        compactFor: resumedWindow,
        compactMisses: 0,
        hasFill: u.context.tokens !== undefined,
        costUsd: u.cost?.usd ?? null,
        limits: u.rateLimits.map(limitOf),
      }))
    }
    await refreshTtl($)
    await loadSounds($)
    await loadPanels($)
    await loadLimit($)
    {
      const at = installOf($.plugin.root)
      if (at) void setupAutoUpdate($, at)
      await startUpdates($)
    }
    const autoOpen = (await $.store.get(PREVIEW_AUTO_KEY).catch(() => undefined)) === true
    await update($, previewAuto, () => autoOpen)
    void refreshSoundFiles($).catch(() => undefined)
    if (cfg.openOnStart) void openPane($, cfg).catch(() => undefined)
    await refreshStatus($, cfg)
    const done = await next(e)
    void refreshSessions($).catch(() => undefined)
    if (resumedWindow > 0) {
      await readCompactWindow($, resumedWindow)
      await refreshStatus($, cfg)
    }
    return done
  })

  on('session.end', async ($, e, next) => {
    if (e.reason === 'clear') {
      await resetAll($)
      await refreshStatus($, cfg)
    }
    // The process goes on in another conversation, whose first request may find no fill: no compaction.
    if (e.reason === 'clear' || e.reason === 'resume') await update($, usage, x => ({ ...normalize(DEFAULT_USAGE, x), hasFill: false }))
    return next(e)
  })

  on('command.run', { command: 'almods' }, async ($, e) => {
    const [verb = '', arg = ''] = e.args.trim().split(/\s+/)
    // No argument toggles: an open pane closes, a closed one opens.
    if (verb === 'close' || verb === 'chiudi' || (verb === '' && (await isPaneOpen($)))) {
      await $.ui.close({ id: PANE })
      return { text: 'ALMods chiuso.' }
    }
    if (verb === 'reset' || verb === 'azzera') {
      await resetAll($)
      await refreshStatus($, cfg)
      return { text: 'ALMods azzerato.' }
    }
    if (verb === 'setup' || verb === 'impostazioni' || verb === 'suoni' || verb === 'sounds') {
      await update($, view, v => ({ ...normalize(DEFAULT_VIEW, v), page: 'setup' as const }))
      const opened = await openPane($, cfg)
      return { text: opened.isPlaced ? 'ALMods: impostazioni (suoni, compattazione anticipata).' : `Il pannello non è ancora visibile: ${opened.reason}` }
    }
    if (verb === 'esplora' || verb === 'explore') {
      await update($, view, v => ({ ...normalize(DEFAULT_VIEW, v), page: 'esplora' as const }))
      const opened = await openPane($, cfg)
      return { text: opened.isPlaced ? 'ALMods: esplora il progetto.' : `Il pannello non è ancora visibile: ${opened.reason}` }
    }
    if (verb === 'piani' || verb === 'plans') {
      await refreshPlans($).catch(() => undefined)
      await update($, view, v => ({ ...normalize(DEFAULT_VIEW, v), page: 'piani' as const }))
      const opened = await openPane($, cfg)
      return { text: opened.isPlaced ? 'ALMods: piani del progetto.' : `Il pannello non è ancora visibile: ${opened.reason}` }
    }
    if (verb === 'sessioni' || verb === 'sessions') {
      await refreshSessions($)
      const list = await getSessions($)
      if (list.length === 0) return { text: 'Nessuna altra sessione salvata in questo progetto.' }
      return { text: ['Sessioni (riprendi con /almods riprendi N):', ...list.map((x, i) => `${i + 1}. ${fmtWhen(x.mtimeMs)}  ${x.title}`)].join('\n') }
    }
    if (verb === 'riprendi' || verb === 'resume') {
      const list = await getSessions($)
      const n = Number(arg)
      const pick = Number.isInteger(n) && n >= 1 ? list[n - 1] : list.find(x => x.id.startsWith(arg) && arg.length >= 4)
      if (!pick) return { text: 'Uso: /almods riprendi N (il numero da /almods sessioni)' }
      return { text: await resumeSession($, pick.id) }
    }
    if (verb === 'layout') {
      const layout: Layout | null = arg === 'compact' || arg === 'wide' || arg === 'auto' || arg === 'mini' ? arg : null
      if (!layout) return { text: 'Uso: /almods layout auto|compact|wide|mini' }
      await update($, view, v => ({ ...normalize(DEFAULT_VIEW, v), layout }))
      const opened = await openPane($, cfg)
      return { text: opened.isPlaced ? `Layout ALMods: ${layout}.` : `Layout impostato a ${layout}; il pannello non è ancora visibile: ${opened.reason}` }
    }
    const opened = await openPane($, cfg)
    if (!opened.isPlaced) return { text: `ALMods non è ancora visibile: ${opened.reason}` }
    return { text: 'ALMods aperto. Selezionalo con ctrl+x tab; 1-6 espandono le schede, f/s/a aprono i dettagli dei permessi.' }
  })

  on('classic.UserPromptSubmit', async ($, e, next) => {
    await noteMode($, e.permission_mode)
    const done = await next(e)
    // A preview is asked for: the model is told to publish it as an artifact, whose link the panel shows.
    if (typeof e.prompt === 'string' && asksPreview(e.prompt)) return { ...done, additionalContext: [...(done.additionalContext ?? []), PREVIEW_HINT] }
    return done
  })

  on('agent.offer', async ($, e, next) => {
    const offered = await next(e)
    if (cfg.architect.test(e.agent) || (cfg.matchDescriptions && cfg.architect.test(e.description))) {
      await update($, roster, r => {
        const x = normalize(DEFAULT_ROSTER, r)
        return x.architectTypes.includes(e.agent) ? x : { architectTypes: [...listOf<string>(x.architectTypes), e.agent].slice(-20) }
      })
    }
    return offered
  })

  // A background task's end reaches the conversation as a <task-notification> prompt, starting a turn or
  // delivered into a running one: either way it passes here first.
  on('prompt.submit', async ($, e, next) => {
    if (typeof e.text === 'string' && e.text.includes('<task-notification>')) {
      for (const n of taskNotices(e.text)) await noteTaskEnd($, n.id, n.status)
    }
    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    // A subagent's turn (its spawn, or a resume by SendMessage) is its card's, not the main turn's.
    if (e.agentId !== undefined) return next(e)
    const [now, cost] = await Promise.all([$.clock.now(), costNow($)])
    await update($, turn, () => ({ ...DEFAULT_TURN, startedAt: now, costAtStart: cost }))
    await update($, main, m => ({ ...normalize(DEFAULT_MAIN, m), isRunning: true }))
    // A background architect's report reaches the main loop as the text opening this turn. The
    // SubagentHandback tool call (in tool.call) normally carries it first; this is the fallback.
    const back = e.text ? handbackOf(e.text) : null
    const a = back ? await getArchitect($) : null
    if (back && a && a.ids.includes(back.from)) {
      const advice = adviceLine(back.body)
      if (advice && advice !== a.lastAdvice) await noteAdvice($, cfg, advice)
    } else if (e.text) {
      // Masked before the cut, so a key the cut would split is masked whole.
      const p = promptLine(redact(e.text))
      await say($, p.who, p.text)
    }
    return next(e)
  })

  on('turn.step', async function* ($, e, next) {
    // The main loop's model is known when its request starts; a long first request shouldn't read "—".
    if (!e.agentId) {
      let isNewModel = false
      await update($, main, m => {
        const x = normalize(DEFAULT_MAIN, m)
        isNewModel = x.model !== '' && x.model !== e.model
        return { ...x, model: e.model, effort: String(e.effort ?? x.effort), steps: x.steps + 1 }
      })
      if (isNewModel) await update($, usage, x => forgetCompactRead(normalize(DEFAULT_USAGE, x)))
      // Under the built-in guard session.compact never runs here. A request that finds the context
      // emptied after a response came back follows a compaction: counted as an estimate (afterFillRead).
      const [u0, live, at] = await Promise.all([getUsage($), $.session.usage().catch(() => null), $.clock.now()])
      let hasFill = u0.hasFill
      if (live) {
        const read = afterFillRead(u0, live.context.tokens !== undefined, at)
        hasFill = read.usage.hasFill
        let isCompaction = false
        if (read.usage !== u0) {
          await update($, usage, x => {
            const r = afterFillRead(normalize(DEFAULT_USAGE, x), live.context.tokens !== undefined, at)
            isCompaction = r.isCompaction
            return r.usage
          })
        }
        if (isCompaction) await say($, WHO_MAIN, 'contesto compattato (stimato)')
      }
      // Time the response as it passes: its first piece that is neither the engine's envelope nor the
      // stop. One clock read in the stream and nothing stored until it has ended.
      const sentAt = await $.clock.now()
      let firstAt: number | null = null
      const s = next(e)
      for await (const c of s) {
        if (firstAt === null && c.kind !== 'engine' && c.kind !== 'stop') firstAt = await $.clock.now()
        yield c
      }
      const result = await s.result
      const speed = result.usage ? stepSpeed(sentAt, firstAt) : null
      if (speed) await update($, main, m => ({ ...normalize(DEFAULT_MAIN, m), speed }))
      // Every main-loop response restarts the prompt cache's lifetime.
      if (result.usage) {
        const at = await $.clock.now()
        await update($, usage, x => ({ ...normalize(DEFAULT_USAGE, x), lastResponseAt: at }))
      }
      // Marked here, not at the next request: two compactions can come with one response between them.
      if (result.usage && !hasFill) await update($, usage, x => afterResponse(normalize(DEFAULT_USAGE, x)))
      return result
    }
    const id = e.agentId
    // A step from an agent whose card finished means it was resumed (SendMessage): it runs again.
    const before = (await getCards($)).find(c => c.id === id)
    if (before && before.status !== 'running') {
      // Flipped in the write: a resume its agent.spawn already logged is not logged again.
      let isResumed = false
      await update($, agents, list =>
        listOf<unknown>(list)
          .map(normalizeCard)
          .map(c => {
            if (c.id !== id || c.status === 'running') return c
            isResumed = true
            return resumeCard(c)
          }),
      )
      if (isResumed) {
        await say($, await whoIs($, id), 'ripreso', 'info', id)
        await refreshStatus($, cfg)
      }
    }
    const result = yield* next(e)
    const [cards, a] = await Promise.all([getCards($), getArchitect($)])
    if (cards.some(c => c.id === id)) {
      const step = { model: e.model, usage: result.usage, stopReason: result.stopReason }
      await update($, agents, list => listOf<unknown>(list).map(normalizeCard).map(c => (c.id === id ? applyStep(c, step) : c)))
      if (result.stopReason === 'max_tokens') await say($, await whoIs($, id), 'raggiunto max_tokens', 'error', id)
    } else if (!a.ids.includes(id)) {
      const now = await $.clock.now()
      await update($, loops, l => stepLoop(listOf<Loop>(l), id, now))
    }
    return result
  })

  on('session.measure', async ($, e, next) => {
    // The compaction window is read once per model window, not on every measurement (a breakdown
    // estimates every category each time): claimed here, in the same write, so no two reads overlap.
    let isStale = false
    await update($, usage, x => {
      const claim = claimCompactRead(normalize(DEFAULT_USAGE, x), e.context.window)
      isStale = claim.isClaimed
      return {
        ...claim.usage,
        pct: e.context.percent ?? null,
        tokens: e.context.tokens ?? null,
        window: e.context.window,
        costUsd: e.cost?.usd ?? null,
        limits: e.rateLimits.map(limitOf),
      }
    })
    if (e.changed.includes('context')) await refreshStatus($, cfg)
    await refreshTtl($)
    const done = await next(e)
    if (isStale) {
      await readCompactWindow($, e.context.window)
      await refreshStatus($, cfg)
    }
    return done
  })

  on('session.compact', async ($, e, next) => {
    // Any compaction reaching this hook, a subagent's or a precompute too, means the guard isn't in the way.
    if (!(await getUsage($)).isCompactHooked) await update($, usage, x => afterCompactHooked(normalize(DEFAULT_USAGE, x)))
    const done = await next(e)
    // A skip is a veto, by a plugin or a blocking PreCompact hook: the conversation stays as it was.
    if (!done.skip && !e.agentId && e.trigger !== 'precompute') {
      const now = await $.clock.now()
      await update($, usage, x => {
        const u = normalize(DEFAULT_USAGE, x)
        return { ...u, compactions: u.compactions + 1, lastCompactAt: now }
      })
      await say($, WHO_MAIN, `contesto compattato (${e.trigger})`)
    }
    return done
  })

  on('tool.check', async ($, e, next) => {
    const verdict = await next(e)
    if (e.tool_use_id) {
      const check: Check = {
        id: e.tool_use_id,
        tool: e.tool,
        bucket: bucketOf(e.tool),
        verdict: verdict.decision === 'allow' ? 'rule' : verdict.decision,
        inSubagent: Boolean(callLoop.get(e.tool_use_id)),
        detail: shorten(describeInput(e.tool, e.input), 90),
        at: await $.clock.now(),
      }
      await update($, gate, g => recordCheck(normalizeGate(g), check))
      // The status line updates when the call settles; only a refusal ends here.
      if (verdict.decision === 'deny') {
        await say($, WHO_GATE, `negato da regola · ${check.detail}`, 'error')
        await refreshStatus($, cfg)
      }
    }
    return verdict
  })

  // A permission prompt, or Claude Code waiting on the person: an answer is needed.
  on('classic.Notification', async ($, e, next) => {
    await cue($, 'risposta')
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    // A question to the person waits for the answer inside the call.
    if (String(e.tool) === 'AskUserQuestion' && !e.agentId) await cue($, 'risposta')
    callLoop.set(e.tool_use_id, e.agentId ?? null)
    const ran = await next(e).finally(() => callLoop.delete(e.tool_use_id))
    const didRun = ran.deny === undefined
    // Settle this call's pending ask, if it had one; skip the write (and the redraw) otherwise.
    const g0 = await getGate($)
    const isSettled = settleCheck(g0, e.tool_use_id, didRun) !== g0
    if (isSettled) await update($, gate, g => settleCheck(normalizeGate(g), e.tool_use_id, didRun))
    // A background agent hands its report back through this tool; an architect's report is its advice.
    if (String(e.tool) === 'SubagentHandback') {
      const message = (e as unknown as { message?: unknown }).message
      const a = e.agentId ? await getArchitect($) : null
      if (a && e.agentId && a.ids.includes(e.agentId) && typeof message === 'string') {
        const advice = adviceLine(message)
        if (advice && advice !== a.lastAdvice) await noteAdvice($, cfg, advice)
      }
      return ran
    }
    if (e.tool === 'Agent') {
      if (isSettled) await refreshStatus($, cfg)
      return ran
    }
    const hasFailed = didRun && ran.isError === true
    // The main conversation's background work: a shell sent to the background, a monitor, a workflow.
    if (didRun && !hasFailed && !e.agentId) await noteTaskCall($, String(e.tool), e as unknown as Record<string, unknown>, ran.result)
    // The explorer lists the files the agent wrote this session, newest first.
    if (didRun && !hasFailed && EDIT_TOOLS.has(e.tool)) {
      const fp = (e as unknown as { file_path?: unknown; notebook_path?: unknown }).file_path ?? (e as unknown as { notebook_path?: unknown }).notebook_path
      if (typeof fp === 'string' && fp) {
        const at = await $.clock.now()
        const isNew = e.tool === 'Write'
        await update($, touched, list => {
          const old = listOf<TouchedFile>(list)
          const was = old.find(x => x.path === fp)
          return [{ path: fp, at, isNew: was ? was.isNew : isNew }, ...old.filter(x => x.path !== fp)].slice(0, MAX_TOUCHED)
        })
      }
    }
    // The plans page follows the agent's task lists as they change.
    if (didRun && !hasFailed && !e.agentId && (e.tool === 'TodoWrite' || e.tool === 'TaskCreate' || e.tool === 'TaskUpdate')) {
      if (e.tool === 'TodoWrite') sessionTodos = todosToItems((e as unknown as { todos?: unknown }).todos)
      if ((await getView($)).page === 'piani') void refreshPlans($).catch(() => undefined)
    }
    // A published artifact: its link goes to the previews panel, and to the browser when auto-open is on.
    if (didRun && !hasFailed && isPublishTool(String(e.tool))) {
      const url = previewUrlIn(ran.result ?? ran.content ?? ran.text)
      if (url) {
        const fields = e as unknown as { title?: unknown; artifact_title?: unknown }
        const title = typeof fields.title === 'string' && fields.title ? fields.title : typeof fields.artifact_title === 'string' ? fields.artifact_title : 'artefatto'
        const at = await $.clock.now()
        await update($, previews, list => addPreview(listOf<Preview>(list), { url, title: stripControl(title), at }))
        await say($, await whoIs($, e.agentId), `anteprima · ${shorten(stripControl(title), 40)}`, 'done', e.agentId ?? null)
        if ((await read($, previewAuto)) === true) void tryOpen($, url)
      }
    }
    const isEdit = !hasFailed && didRun && EDIT_TOOLS.has(e.tool)
    const t0 = await getTurn($)
    if (isEdit || hasFailed || (!e.agentId && t0.errorStreak > 0)) {
      await update($, turn, t => afterCall(normalize(DEFAULT_TURN, t), { inSubagent: Boolean(e.agentId), hasFailed, isEdit }))
    }
    const text = shorten(describeInput(e.tool, e), 64)
    if (e.agentId) {
      const id = e.agentId
      await update($, agents, list =>
        listOf<unknown>(list)
          .map(normalizeCard)
          .map(c => (c.id === id ? noteTool(c, { tool: e.tool, text, isError: hasFailed || ran.deny !== undefined }) : c)),
      )
    }
    // The log keeps what is worth a glance: refusals, errors and edits; the rest is on the cards.
    if (ran.deny !== undefined) await say($, await whoIs($, e.agentId), `${text}  negato`, 'error', e.agentId ?? null)
    else if (hasFailed) await say($, await whoIs($, e.agentId), `${text}  ✗`, 'error', e.agentId ?? null)
    else if (isEdit) await say($, await whoIs($, e.agentId), text, 'info', e.agentId ?? null)
    if (isSettled || !didRun) await refreshStatus($, cfg)
    return ran
  })

  // A server-side review tool never reaches tool.call: it shows only in the assistant's rows.
  // Only response rows carry them. A managed plugin may pass user plugins over on other doors.
  on('session.append', { door: 'response' }, async ($, e, next) => {
    if (!e.agentId && e.message.type === 'assistant') {
      const a = await getArchitect($)
      // Consults this row opened: their result may be in the same row, after the stale read above.
      const opened = new Set<string>()
      for (const block of e.message.content as unknown as readonly ServerBlock[]) {
        if (block.type === 'server_tool_use' && block.name && block.id && cfg.architect.test(block.name)) {
          if (a.seen.includes(block.id)) continue
          const id = block.id
          await update($, architect, x => {
            const y = normalize(DEFAULT_ARCHITECT, x)
            return { ...y, seen: [...listOf<string>(y.seen), id].slice(-60) }
          })
          opened.add(id)
          await consultStarted($, cfg, id, `${block.name} tool`)
        } else if (block.type.endsWith('_tool_result') && block.tool_use_id) {
          const id = block.tool_use_id
          const isOpen = opened.has(id) || (await getArchitect($)).consults.some(c => c.id === id && c.endAt === null)
          if (isOpen) await consultEnded($, cfg, null, id)
        }
      }
    }
    return next(e)
  })

  on('agent.spawn', async ($, e, next) => {
    const started = await next(e)
    if (!e.parentAgentId) await noteMode($, e.permissionMode)
    if (started.deny !== undefined || !started.agentId) return started
    const id = started.agentId
    if (await isArchitectType($, cfg, e.subagentType)) {
      await update($, architect, a => {
        const x = normalize(DEFAULT_ARCHITECT, a)
        return { ...x, ids: [...listOf<string>(x.ids), id].slice(-40) }
      })
      await update($, loops, l => listOf<Loop>(l).filter(x => x.id !== id))
      await consultStarted($, cfg, id, e.subagentType.split(':').pop() ?? 'agent')
      return started
    }
    const card: AgentCard = {
      ...normalizeCard({}),
      id,
      type: e.name ?? e.subagentType,
      model: started.model,
      // Kept whole for the expanded card, so masked and cleaned here rather than by a cut.
      description: stripControl(redact(e.description ?? '')),
      spawnedAt: await $.clock.now(),
    }
    // Decided in the write: a resume whose first step already put its card back to running is not logged again.
    let isNew = true
    let isResumed = false
    await update($, agents, list => {
      const cards = listOf<unknown>(list).map(normalizeCard)
      const known = cards.find(c => c.id === id)
      isNew = known === undefined
      isResumed = known !== undefined && known.status !== 'running'
      return addCard(cards, card)
    })
    await update($, loops, l => listOf<Loop>(l).filter(x => x.id !== id))
    if (isNew || isResumed) await say($, shorten(cardTitle(card), 12), isNew ? `avviato · ${card.type}` : 'ripreso', 'info', id)
    await refreshStatus($, cfg)
    return started
  })

  on('turn.complete', async ($, e, next) => {
    const done = await next(e)
    const id = e.agentId
    const now = await $.clock.now()
    if (!id) {
      const [t, cards, cost] = await Promise.all([getTurn($), getCards($), costNow($)])
      const r = receiptOf(t, {
        durationMs: e.durationMs,
        agentsSince: cards.filter(c => c.spawnedAt >= t.startedAt).length,
        costNow: cost,
        reason: e.reason,
      })
      await update($, receipt, () => r)
      await update($, main, m => ({ ...normalize(DEFAULT_MAIN, m), isRunning: false }))
      await refreshStatus($, cfg)
      if (e.reason === 'answer') await cue($, 'fine')
      void compactIfOver($).catch(() => undefined)
      return done
    }
    if ((await getArchitect($)).ids.includes(id)) {
      await consultEnded($, cfg, e.answer, id)
      return done
    }
    const cards = await getCards($)
    if (cards.some(c => c.id === id)) {
      const status = e.reason === 'answer' ? 'done' : e.reason === 'aborted' ? 'stopped' : 'failed'
      await update($, agents, list =>
        listOf<unknown>(list)
          .map(normalizeCard)
          .map(c => (c.id === id ? { ...c, status, endedAt: now, answer: shorten(redact(e.answer), 400) } : c)),
      )
      // This run's own length: a resumed agent's card clock also spans the idle time between runs.
      const took = fmtDuration(e.durationMs)
      await say($, await whoIs($, id), status === 'done' ? `finito · ${took}` : statusIt(status), status === 'done' ? 'done' : 'error', id)
    } else {
      await update($, loops, l => listOf<Loop>(l).map(x => (x.id === id ? { ...x, isDone: true, lastAt: now } : x)))
    }
    await refreshStatus($, cfg)
    return done
  })

  // ---------------------------------------------------------------- drawing

  // After a surface module faults on a surface, this load draws it there as plain text; the other
  // module, and other surfaces, keep theirs. Keyed by faultKey: `desktop:spinner.tsx`. `ui.fault` came in
  // Claude Code 2.1.289, and an older engine refuses to load a module that hooks it: the floor the README
  // states and CI's oldest leg tests.
  const faulted = new Set<string>()
  on('ui.fault', async ($, e, next) => {
    const key = faultKey(e.surface, e.module)
    if (e.requestId === PANE && !faulted.has(key)) {
      faulted.add(key)
      $.ui.log(`almods: ${e.module} in errore su ${e.surface} (${e.phase}: ${e.reason}); disegnato senza animazione`)
      $.ui.invalidate('ui.render')
    }
    return next(e)
  })

  // The explorer's keys, while the pane holds the keyboard: arrows and page keys move the selection;
  // the tree is walked as in a file manager's side tree: → opens a folder or steps into it, ← closes it or
  // steps to the folder above (at the top level: nothing), Enter opens a file or opens/closes a folder.
  // Other pages and keys go on.
  on('ui.key', { component: 'Pane', requestId: PANE }, async ($, e, next) => {
    // The key must be answered within 50 ms, `$` calls included, or it goes on to the host, whose arrows then
    // move the focus out of the pane. So the answer comes from what was drawn, at once; the write follows unawaited
    // (opening a folder redraws after reading it from disk, which can take longer than that).
    // The permissions families by their initials, as hotkeys would, without the `f:` drawn before each cell.
    const fam = GATE_KEYS[e.key]
    if (gateDrawn && fam && !e.ctrl && !e.meta) {
      void toggleGate($, fam).catch(() => {})
      return {}
    }
    // The cards' numbers, as hotkeys would, without the number drawn before each description.
    const card = /^[1-9]$/.test(e.key) && !e.ctrl && !e.meta ? cardsDrawn[Number(e.key) - 1] : undefined
    if (card) {
      void update($, view, x => ({ ...normalize(DEFAULT_VIEW, x), expanded: normalize(DEFAULT_VIEW, x).expanded === card ? null : card })).catch(() => {})
      return {}
    }
    const d = exploreDrawn
    if (!d || e.ctrl || e.meta) return next(e)
    const write = (fn: (v: View) => View) => void update($, view, x => fn(normalize(DEFAULT_VIEW, x))).catch(() => {})
    // A pending removal answers y or Enter; any other key drops it, and n is taken for that.
    if (d.confirm) {
      const rel = d.confirm
      d.confirm = null
      if (e.key === 'y' || e.key === 's' || e.key === 'return') void confirmRecycle($, d.root, rel)
      else write(v => ({ ...v, exploreConfirm: null }))
      return e.key === 'y' || e.key === 's' || e.key === 'return' || e.key === 'n' ? {} : next(e)
    }
    const nav = exploreWindow({ sel: d.sel, top: d.top }, d.entries.length, d.rows)
    // The selection is kept here as well, so a quick run of keys builds on the last one before it is drawn.
    const select = (to: { sel: number; top: number }) => {
      d.sel = to.sel
      d.top = to.top
      write(v => ({ ...v, exploreSel: to.sel, exploreTop: to.top }))
    }
    const moved = exploreMove(nav, e.key, d.entries.length, d.rows)
    if (moved) {
      select(moved)
      return {}
    }
    const toggle = (rel: string) => write(v => ({ ...v, exploreOpen: toggleOpen(cleanOpen(v.exploreOpen), rel), exploreSel: nav.sel, exploreTop: nav.top }))
    // ← and → stay in the tree, even where they have nothing to do: they never go on to the host.
    const tk = treeKey(d.entries, nav.sel, e.key === 'backspace' ? 'left' : e.key)
    if (tk) {
      if (tk.toggle) toggle(tk.toggle)
      else if (tk.sel !== undefined) select(exploreWindow({ sel: tk.sel, top: nav.top }, d.entries.length, d.rows))
      return {}
    }
    const x = d.entries[nav.sel]
    if (e.key === 'delete' && x) {
      d.confirm = x.rel
      write(v => ({ ...v, exploreConfirm: x.rel }))
      return {}
    }
    if (e.key === 'return' && x) {
      if (x.kind === 'dir') toggle(x.rel)
      else void tryOpenPath($, `${d.root}/${x.rel}`, false)
      return {}
    }
    return next(e)
  })

  // The wheel over the explorer moves its list: the list is drawn as a window, so the pane itself never scrolls.
  on('ui.scroll', { component: 'Pane', requestId: PANE }, async ($, e, next) => {
    // The wheel over the dashboard moves the session log, or the agents' lanes when the log is hidden or
    // holds no more than it shows.
    const lg = logDrawn
    if (lg && lg.n > lg.rows) {
      await update($, view, x => {
        const y = normalize(DEFAULT_VIEW, x)
        return { ...y, logTop: windowTop((y.logTop ?? 0) + e.by, lg.n, lg.rows) }
      })
      return {}
    }
    const ag = agentsDrawn
    if (ag && ag.n > ag.rows) {
      await update($, view, x => {
        const y = normalize(DEFAULT_VIEW, x)
        return { ...y, agentsTop: laneScroll(y.agentsTop, e.by, ag.n, ag.rows) }
      })
      return {}
    }
    const d = exploreDrawn
    if (!d || d.entries.length <= d.rows) return next(e)
    const v = normalize(DEFAULT_VIEW, await read($, view))
    if (v.page !== 'esplora') return next(e)
    const nav = exploreScroll({ sel: v.exploreSel ?? 0, top: v.exploreTop ?? 0 }, e.by, d.entries.length, d.rows)
    await update($, view, x => ({ ...normalize(DEFAULT_VIEW, x), exploreSel: nav.sel, exploreTop: nav.top }))
    return {}
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const els = $.ui.resolve(e)
    const { Box, Text, Link } = els
    // Every key reads as one: its label underlined. A Button with children of its own underlines them there.
    const Button = (p: Parameters<typeof els.Button>[0]) => {
      const kids = (p as { children?: unknown }).children
      const hasKids = Array.isArray(kids) ? kids.length > 0 : kids != null
      return hasKids || p.label === undefined ? (
        <els.Button {...p}>{kids as RenderChildren}</els.Button>
      ) : (
        <els.Button {...p}>
          <Text underline {...(p.dimColor ? { dimColor: true } : {})}>
            {p.label}
          </Text>
        </els.Button>
      )
    }
    agentsDrawn = null
    logDrawn = null
    cardsDrawn = []
    gateDrawn = false
    const hasClient = 'Client' in els
    const hasClock = hasClient && !faulted.has(faultKey(e.surface, 'elapsed.tsx'))
    const hasSpin = hasClient && cfg.motion && !faulted.has(faultKey(e.surface, 'spinner.tsx'))
    const [m, u, a, g, cards, lp, lines, t, r, v, now, ss, pv, pvAuto, tk] = await Promise.all([
      getMain($),
      getUsage($),
      getArchitect($),
      getGate($),
      getCards($),
      getLoops($),
      getLog($),
      getTurn($),
      read($, receipt),
      getView($),
      $.clock.now(),
      getSessions($),
      getPreviews($),
      read($, previewAuto),
      getTasks($),
    ])
    // The body's own width, down to the narrowest dock Claude Code seats (24): a wider drawing is cut off at the frame.
    const W = Math.max(24, e.props.bodyColumns)
    const setPage = (page: 'dash' | 'setup' | 'piani' | 'esplora') => update($, view, x => ({ ...normalize(DEFAULT_VIEW, x), page }))

    // ---- explorer: the project's folders and files, the session's artifacts on top; a press opens
    if (v.page === 'esplora') {
      const root = (await $.session.cwd().catch(() => '')).replace(/[\\/]+$/, '')
      const abs = (rel: string) => (rel ? `${root}/${rel}` : root)
      const open = cleanOpen(v.exploreOpen)
      const [tree, tf] = await Promise.all([
        root ? walkTree(rel => $.fs.list(abs(rel)), open, MAX_EXPLORE_ENTRIES) : Promise.resolve({ rows: [], total: 0, rootOk: false }),
        getTouched($),
      ])
      const all = tree.rows
      const inner = W - 4
      // The right-hand column, the same width on every row: a size's number right-aligned, its unit after it.
      const SIDE_W = 8
      // The extension's column in the session's rows, before the time: `.md`, `.tsx`, `web` for a published page.
      const TAG_W = 5
      const fileRow = (
        key: string,
        label: string,
        side: { tag: string; time: string } | { num: string; unit: string },
        onPress: () => unknown,
        color?: string,
        isSel?: boolean,
        bar?: string,
        depth = 0,
      ) => (
        <Box key={`${key}-row`} width={inner} overflow="hidden">
          {bar !== undefined ? (
            <Box flexShrink={0} width={2}>
              <Text color={isSel ? C.main : C.faint} bold>
                {isSel ? '❯' : ' '}
              </Text>
            </Box>
          ) : null}
          {/* The tree's step in: two columns a level, never more than half the row. */}
          {depth > 0 ? <Box key={`${key}-in`} flexShrink={0} width={Math.min(depth * 2, Math.floor(inner / 2))} /> : null}
          <Box flexGrow={1} overflow="hidden">
            <Button key={key} plain dimColor={bar !== undefined && !isSel} label={shorten(label, Math.max(8, inner - SIDE_W - 6 - depth * 2 - ('tag' in side ? TAG_W + 1 : 0)))} onPress={onPress} />
          </Box>
          {'tag' in side ? (
            // The kind of file first, in its own column, bold: easier to tell apart than at the end of the path.
            <Box key={`${key}-side`} flexShrink={0} marginLeft={1} width={TAG_W + 1 + SIDE_W}>
              <Box width={TAG_W} justifyContent="flex-end">
                <Text color={C.text} bold>
                  {side.tag}
                </Text>
              </Box>
              <Box width={SIDE_W} marginLeft={1} justifyContent="flex-end">
                <Text color={color ?? C.faint}>{side.time}</Text>
              </Box>
            </Box>
          ) : (
            <Box flexShrink={0} marginLeft={1} width={SIDE_W}>
              <Box width={SIDE_W - 3} justifyContent="flex-end">
                <Text color={color ?? C.faint}>{side.num}</Text>
              </Box>
              <Box width={2} marginLeft={1}>
                <Text color={color ?? C.faint}>{side.unit}</Text>
              </Box>
            </Box>
          )}
          {bar ? (
            <Box flexShrink={0} marginLeft={1} width={1}>
              <Text color={bar === '┃' ? C.main : C.faint}>{bar}</Text>
            </Box>
          ) : null}
        </Box>
      )
      const artifacts = [
        ...pv.map((x, i) => fileRow(`ex-art-${i}`, `↗ ${x.title}`, { tag: 'web', time: fmtClock(x.at).slice(0, 5) }, () => tryOpen($, x.url), C.main)),
        ...tf.map((x, i) => {
          const rel = relUnder(root, x.path)
          return fileRow(`ex-mod-${i}`, `${x.isNew ? '✚' : '✎'} ${rel ?? x.path}`, { tag: extTag(x.path), time: fmtClock(x.at).slice(0, 5) }, () => tryOpenPath($, x.path, false))
        }),
      ]
      const crumbs = nameOf(root)
      // The list takes the rows the rest leaves: header, the artifacts' box, the folder box's border and path.
      const bodyRows = e.props.scroll?.bodyRows ?? e.viewport?.rows ?? 40
      const above = 1 + (artifacts.length > 0 ? 1 + 2 + 1 + artifacts.length : 0) + 1 + 2 + 1 + 1 + 1 + 1
      const listRows = Math.max(3, bodyRows - above)
      const nav = exploreWindow({ sel: v.exploreSel ?? 0, top: v.exploreTop ?? 0 }, all.length, listRows)
      const thumb = scrollThumb(nav.top, all.length, listRows)
      const shown = all.slice(nav.top, nav.top + listRows)
      exploreDrawn = { root, rows: listRows, entries: all, sel: nav.sel, top: nav.top, confirm: v.exploreConfirm && isDeletableRel(v.exploreConfirm) ? v.exploreConfirm : null }
      const pick = (i: number, then: () => unknown) => async () => {
        await update($, view, x => ({ ...normalize(DEFAULT_VIEW, x), exploreSel: i, exploreTop: nav.top }))
        await then()
      }
      // A press on a folder opens or closes it in place; the selection stays on it.
      const toggle = (rel: string) => update($, view, x => {
        const w = normalize(DEFAULT_VIEW, x)
        return { ...w, exploreOpen: toggleOpen(cleanOpen(w.exploreOpen), rel) }
      })
      return (
        <Box flexDirection="column" width={W}>
          <Box justifyContent="space-between" width={W}>
            <Text bold wrap="truncate">
              ESPLORA
            </Text>
            <Box flexShrink={0} columnGap={2}>
              <Button key="ex-folder" plain dimColor label="apri cartella" onPress={() => tryOpenPath($, root, true)} />
              <Button key="ex-back" plain label="← pannello" onPress={() => setPage('dash')} />
            </Box>
          </Box>
          {artifacts.length > 0 ? (
            <Box key="ex-artifacts" flexDirection="column" borderStyle="round" borderColor={C.agent} paddingX={1} marginTop={1} width={W}>
              <Text color={C.main} bold>
                artefatti e file di questa sessione
              </Text>
              {artifacts}
            </Box>
          ) : null}
          <Box key="ex-files" flexDirection="column" borderStyle="round" borderColor={C.agent} paddingX={1} marginTop={1} width={W}>
            <Text color={C.dim} wrap="truncate-start">
              {crumbs}
            </Text>
            {!root ? <Text color={C.faint}>cartella del progetto non disponibile</Text> : null}
            {root && !tree.rootOk ? <Text color={C.warn}>cartella non leggibile</Text> : null}
            {root && tree.rootOk && all.length === 0 ? <Text color={C.faint}>cartella vuota</Text> : null}
            {shown.map((x, j) => {
              const i = nav.top + j
              const bar = thumb ? (j >= thumb.start && j < thumb.start + thumb.size ? '┃' : '│') : ''
              const isSel = i === nav.sel
              return x.kind === 'dir'
                ? fileRow(`ex-e-${i}`, `${x.open ? '▾' : '▸'} ${x.name}/`, { num: '', unit: '' }, pick(i, () => toggle(x.rel)), C.text, isSel, bar, x.depth)
                : fileRow(`ex-e-${i}`, `· ${x.name}`, sizeParts(x.size), pick(i, () => tryOpenPath($, abs(x.rel), false)), undefined, isSel, bar, x.depth)
            })}
            {/* The status row stands apart from the list, under a rule. */}
            {all.length > 0 ? (
              <Text key="ex-rule" color={C.faint}>
                {'─'.repeat(inner)}
              </Text>
            ) : null}
            {(() => {
              // The removal asks first; what it removes goes to the Recycle Bin.
              const ask = v.exploreConfirm && isDeletableRel(v.exploreConfirm) ? v.exploreConfirm : null
              const sel = all[nav.sel]
              if (ask) {
                const name = ask.split('/').pop() ?? ask
                const isDir = all.some(x => x.kind === 'dir' && x.rel === ask)
                return (
                  <Box key="ex-confirm" width={inner} columnGap={2}>
                    <Text color={C.warn} bold wrap="truncate">
                      {`Cestinare ${isDir ? 'la cartella' : ''} ${shorten(name, Math.max(6, inner - 40))}${isDir ? ' e tutto il contenuto' : ''}?`.replace('  ', ' ')}
                    </Text>
                    <Box flexShrink={0} columnGap={2}>
                      <Button key="ex-del-yes" plain label="sì, cestina" onPress={() => confirmRecycle($, root, ask)} />
                      <Button key="ex-del-no" plain dimColor label="annulla" onPress={() => update($, view, x => ({ ...normalize(DEFAULT_VIEW, x), exploreConfirm: null }))} />
                    </Box>
                  </Box>
                )
              }
              return (
                <Box key="ex-actions" width={inner} justifyContent="space-between" columnGap={1}>
                  <Text color={C.faint} wrap="truncate">
                    {all.length > 0
                      ? `${nav.sel + 1}/${all.length}${tree.total > all.length ? ` (+${tree.total - all.length})` : ''} · ↑↓ scegli · →← apri/chiudi · ⏎ apri · Canc elimina`
                      : ''}
                  </Text>
                  {sel ? (
                    <Box flexShrink={0}>
                      <Button
                        key="ex-del"
                        plain
                        dimColor
                        label="elimina"
                        onPress={() => update($, view, x => ({ ...normalize(DEFAULT_VIEW, x), exploreConfirm: sel.rel, exploreSel: nav.sel, exploreTop: nav.top }))}
                      />
                    </Box>
                  ) : null}
                </Box>
              )
            })()}
          </Box>
        </Box>
      )
    }
    exploreDrawn = null

    // ---- plans page: the project's development plans, each with its completion; a press opens one
    if (v.page === 'piani') {
      const list = await getPlans($)
      const openId = v.planOpen ?? null
      const bar = (pct: number | null, width: number) => {
        const n = Math.max(4, width)
        const full = pct === null ? 0 : Math.round((pct / 100) * n)
        return { on: '▰'.repeat(full), off: '▱'.repeat(n - full) }
      }
      const mark = (st: PlanItem['status']) => (st === 'done' ? '✓' : st === 'doing' ? '◐' : '○')
      const planBox = (x: PlanInfo, i: number) => {
        const pr = planProgress(x.items)
        const isOpen = openId === x.id
        const color = pr.pct === null ? C.faint : pr.pct >= 100 ? C.gate : pr.pct >= 50 ? C.amber : C.main
        const tail = pr.pct === null ? 'nessun passo' : `${pr.done}/${pr.total} · ${pr.pct}%`
        const b = bar(pr.pct, W - 4 - tail.length - 1)
        return (
          <Box key={`plan-${i}`} flexDirection="column" borderStyle="round" borderColor={C.agent} paddingX={1} width={W} flexShrink={0}>
            <Box justifyContent="space-between" columnGap={1}>
              <Box flexGrow={1} overflow="hidden">
                <Button
                  key={`plan-open-${i}`}
                  plain
                  label={shorten(`${isOpen ? '▾' : '▸'} ${x.title}`, Math.max(8, W - 4 - 12))}
                  onPress={() => update($, view, y => ({ ...normalize(DEFAULT_VIEW, y), planOpen: normalize(DEFAULT_VIEW, y).planOpen === x.id ? null : x.id }))}
                />
              </Box>
              <Box flexShrink={0}>
                <Text color={C.faint}>{`${x.kind === 'piano' ? 'piano' : 'attività'} · ${fmtWhen(x.mtimeMs).slice(0, 5)}`}</Text>
              </Box>
            </Box>
            {x.summary ? (
              <Text dimColor wrap="truncate">
                {x.summary}
              </Text>
            ) : null}
            <Box width={W - 4} columnGap={1}>
              <Box flexShrink={0}>
                <Text color={color}>{b.on}</Text>
                <Text color={C.faint}>{b.off}</Text>
              </Box>
              <Text color={color} wrap="truncate">
                {tail}
              </Text>
            </Box>
            {isOpen
              ? x.items.map((it, k) => (
                  <Box key={`plan-${i}-item-${k}`} width={W - 4} columnGap={1}>
                    <Box flexShrink={0}>
                      <Text color={it.status === 'done' ? C.gate : it.status === 'doing' ? C.amber : C.faint}>{mark(it.status)}</Text>
                    </Box>
                    <Text color={it.status === 'done' ? C.dim : C.text} wrap="truncate">
                      {it.text}
                    </Text>
                  </Box>
                ))
              : null}
          </Box>
        )
      }
      return (
        <Box flexDirection="column" width={W}>
          <Box justifyContent="space-between" width={W}>
            <Text bold wrap="truncate">
              PIANI · progetto
            </Text>
            <Box flexShrink={0} columnGap={2}>
              <Button key="plans-refresh" plain dimColor label="🔄" onPress={() => refreshPlans($)} />
              <Button key="plans-back" plain label="← pannello" onPress={() => setPage('dash')} />
            </Box>
          </Box>
          {list.length === 0 ? (
            <Box marginTop={1} width={W}>
              <Text color={C.faint} wrap="wrap">
                Nessun piano in questo progetto: compaiono qui le liste di attività create dall'agente e i piani scritti in modalità piano (shift+tab).
              </Text>
            </Box>
          ) : e.surface === 'terminal' ? (
            <Box key="plans-scroll" flexDirection="column" overflowY="scroll">
              {list.map(planBox)}
            </Box>
          ) : (
            list.map(planBox)
          )}
        </Box>
      )
    }

    // ---- sounds setup page: in place of the dashboard until closed
    if (v.page === 'setup' || v.page === 'suoni') {
      const [snd, files, limit, upd] = await Promise.all([getSounds($), read($, soundFiles), getLimit($), read($, updates)])
      const updOn = (upd?.minutes ?? 30) > 0
      const at = installOf($.plugin.root)
      const list = listOf<string>(files)
      const tryPlay = async (file: string) => {
        try {
          await playSound($, file)
        } catch (err) {
          $.ui.toast(`Suono non riprodotto: ${err instanceof Error ? err.message : String(err)}`)
        }
      }
      const cueBox = (k: SoundKey) => {
        const c = snd[k]
        const step = (dir: 1 | -1) => async () => {
          const file = stepSound(list, c.file, dir)
          await changeSounds($, p => ({ ...p, [k]: { ...p[k], file } }))
          void tryPlay(file)
        }
        return (
          <Box key={`snd-${k}`} flexDirection="column" borderStyle="round" borderColor={C.agent} paddingX={1} marginTop={1} width={W}>
            <Box justifyContent="space-between">
              <Text color={c.on ? C.gate : C.dim} bold wrap="truncate">
                {SOUND_LABEL[k]}
              </Text>
              <Box flexShrink={0}>
                <Button
                  key={`snd-${k}-on`}
                  plain
                  label={c.on ? '● attivo' : '○ spento'}
                  onPress={() => changeSounds($, p => ({ ...p, [k]: { ...p[k], on: !p[k].on } }))}
                />
              </Box>
            </Box>
            <Box columnGap={1} width={W - 4} overflow="hidden">
              <Box flexShrink={0}>
                <Button key={`snd-${k}-prev`} plain label="‹" onPress={step(-1)} />
              </Box>
              <Box flexGrow={1} overflow="hidden">
                <Text wrap="truncate">{soundName(c.file)}</Text>
              </Box>
              <Box flexShrink={0} columnGap={1}>
                <Button key={`snd-${k}-next`} plain label="›" onPress={step(1)} />
                <Button key={`snd-${k}-test`} plain label="▶ prova" onPress={() => tryPlay(c.file)} />
              </Box>
            </Box>
          </Box>
        )
      }
      return (
        <Box flexDirection="column" width={W}>
          <Box justifyContent="space-between" width={W}>
            <Text bold wrap="truncate">
              SETUP · impostazioni
            </Text>
            <Box flexShrink={0}>
              <Button key="snd-back" plain label="← pannello" onPress={() => setPage('dash')} />
            </Box>
          </Box>
          <Box marginTop={1} width={W}>
            <Text color={C.main} bold>
              SUONI
            </Text>
          </Box>
          {SOUND_KEYS.map(cueBox)}
          <Box width={W}>
            <Text color={C.faint} wrap="wrap">
              {list.length === 0
                ? `Cartella ${SOUND_DIR} non trovata: i suoni funzionano solo su Windows.`
                : `‹ › cambiano suono (e lo fanno sentire), ▶ prova lo ripete. I file vengono da ${SOUND_DIR}; le scelte valgono per tutte le sessioni.`}
            </Text>
          </Box>
          <Box marginTop={1} width={W}>
            <Text color={C.main} bold>
              CONTESTO
            </Text>
          </Box>
          <Box key="limit-box" flexDirection="column" borderStyle="round" borderColor={C.agent} paddingX={1} marginTop={1} width={W}>
            <Box justifyContent="space-between">
              <Text color={limit.on ? C.gate : C.dim} bold wrap="truncate">
                compattazione anticipata
              </Text>
              <Box flexShrink={0}>
                <Button key="limit-on" plain label={limit.on ? '● attiva' : '○ spenta'} onPress={() => changeLimit($, l => ({ ...l, on: !l.on }))} />
              </Box>
            </Box>
            <Box columnGap={1} width={W - 4} overflow="hidden">
              <Box flexShrink={0}>
                <Text dimColor>soglia</Text>
              </Box>
              <Box flexShrink={0}>
                <Button key="limit-down" plain dimColor={limit.pct <= LIMIT_MIN} label="‹" onPress={() => changeLimit($, l => ({ ...l, pct: stepLimit(l.pct, -1) }))} />
              </Box>
              <Box flexShrink={0} width={4} justifyContent="flex-end">
                <Text color={limit.on ? C.text : C.dim} bold>{`${limit.pct}%`}</Text>
              </Box>
              <Box flexShrink={0}>
                <Button key="limit-up" plain dimColor={limit.pct >= LIMIT_MAX} label="›" onPress={() => changeLimit($, l => ({ ...l, pct: stepLimit(l.pct, 1) }))} />
              </Box>
            </Box>
          </Box>
          <Box width={W}>
            <Text color={C.faint} wrap="wrap">
              {`A fine turno, se il contesto ${CTX_ICON} ha superato la soglia, ALMods compatta la chat da solo, come /compact, prima della soglia automatica di Claude Code. ‹ › cambiano la soglia di 5 punti (da ${LIMIT_MIN}% a ${LIMIT_MAX}%); la scelta vale per tutte le sessioni.`}
            </Text>
          </Box>
          <Box marginTop={1} width={W}>
            <Text color={C.main} bold>
              AGGIORNAMENTI
            </Text>
          </Box>
          <Box key="upd-box" flexDirection="column" borderStyle="round" borderColor={C.agent} paddingX={1} marginTop={1} width={W}>
            <Box justifyContent="space-between">
              <Text color={updOn && at ? C.gate : C.dim} bold wrap="truncate">
                controllo periodico
              </Text>
              <Box flexShrink={0} columnGap={1}>
                <Button key="upd-down" plain label="‹" onPress={() => stepUpdates($, -1)} />
                <Box width={10} justifyContent="center">
                  <Text color={updOn ? C.text : C.dim} bold>
                    {updOn ? `ogni ${upd?.minutes} min` : 'spento'}
                  </Text>
                </Box>
                <Button key="upd-up" plain label="›" onPress={() => stepUpdates($, 1)} />
              </Box>
            </Box>
            <Box columnGap={1} width={W - 4} overflow="hidden">
              <Text dimColor wrap="truncate">
                {at ? `marketplace ${at.marketplace} · v${pluginVersion || '?'}${upd?.status ? ` · ${upd.status}` : ''}` : 'caricato da cartella (--plugin-dir): nessun aggiornamento'}
              </Text>
              {at ? (
                <Box flexShrink={0}>
                  <Button key="upd-now" plain label="↻ controlla ora" onPress={() => checkUpdate($, at)} />
                </Box>
              ) : null}
            </Box>
          </Box>
          <Box width={W}>
            <Text color={C.faint} wrap="wrap">
              Alla prima installazione ALMods attiva l'aggiornamento automatico del suo marketplace, così Claude Code installa l'ultima versione a ogni avvio. Durante la sessione controlla anche ogni tot minuti (‹ › spento, 15, 30, 60): se trova una versione nuova la installa e ricarica i plugin appena la sessione è ferma. La scelta vale per tutte le sessioni.
            </Text>
          </Box>
        </Box>
      )
    }
    const layout = v.layout ?? cfg.layout
    const isWide = layout === 'wide' || (layout === 'auto' && W >= 110)
    const colW = isWide ? Math.floor((W - 2) / 2) : W
    const modelName = prettyModel(m.model)
    const viewed = e.props.view?.agentId ?? null
    const advising = isAdvising(a)
    const running = cards.filter(c => c.status === 'running')
    const showArchitect = a.consults.length > 0 || a.ids.length > 0
    // A panel with nothing to show yet takes no room: most sessions never spawn an agent.
    const isEmpty: Record<Panel, boolean> = {
      main: false,
      architect: !showArchitect,
      gate: g.recent.length === 0 && gateSummary(g).total === 0,
      agents: cards.length === 0 || !!v.hideAgents,
      tasks: tk.length === 0 || !!v.hideTasks,
      // With the agents shown, the other loops are counted in their title.
      loops: lp.length === 0 || (cfg.panels.includes('agents') && cards.length > 0 && !v.hideAgents),
      receipt: !m.isRunning && !r,
      previews: pv.length === 0,
      sessions: ss.length === 0 || !!v.hideSessions,
      log: !!v.hideLog,
    }
    const panels = cfg.panels.filter(p => !isEmpty[p])
    const gateShown = gateList(v.gateShown)
    const decider = m.mode === 'auto' ? 'classif.' : 'tu'

    // A box's activity in the inside top-right corner: a braille spinner turning while it works. The cell is
    // kept when still, so the title row's text never moves as the spinner starts and stops. With motion
    // off it stands on its first frame.
    const spin = (key: string, active: boolean, color: string) => (
      <Box key={`${key}-cell`} width={1} height={1} flexShrink={0}>
        {!active ? null : hasSpin ? (
          <els.Client key={key} module="./spinner.tsx" width={1} height={1} props={{ active: true, color }} />
        ) : (
          <Text color={color}>⠋</Text>
        )}
      </Box>
    )

    // A start time of 0 is unknown (state saved before it was recorded): no clock, not decades.
    const clock = (key: string, since: number, endAt: number | null, color: string) =>
      since <= 0 ? (
        <Text color={color}>—</Text>
      ) : hasClock ? (
        <els.Client key={key} module="./elapsed.tsx" props={{ since, now, endAt, color }} />
      ) : (
        <Text color={color}>{fmtTimer((endAt ?? now) - since)}</Text>
      )

    const isTerminal = e.surface === 'terminal'
    // A row of marks (gate checks, loop dots), sized by `marksIn`. Should a surface draw them wider
    // still, the row is cut at its box rather than running past it.
    const markRow = (marks: RenderChildren, lead = 0) => (
      <Box overflow="hidden" {...(lead ? { marginLeft: lead } : {})}>
        <Text wrap="truncate-start">{marks}</Text>
      </Box>
    )
    // A terminal's border row stands apart from the text above it; a graphical surface draws the
    // border flush against it, so the header keeps one row of air there.
    const headGap = isTerminal ? 0 : 1
    const ver = await readVersion($)
    // A trailing space keeps the version off the frame.
    const verText = ver ? `v${ver} ` : ''
    // The project's root and the session's current folder, on one row under the name.
    const rootPath = await $.session.root().catch(() => '')
    const curPath = await $.session.cwd().catch(() => '')
    const hasPath = Boolean(rootPath || curPath)
    // The window's size, rows × columns, under the version.
    const winRows = e.viewport?.rows ?? e.props.scroll?.bodyRows ?? 0
    const winCols = e.viewport?.columns ?? e.props.bodyColumns
    const dimsText = winRows > 0 && W >= 30 ? `${winRows}×${winCols}` : ''
    const headRows = hasPath || dimsText ? 2 : 1

    // A line of coloured pieces, drawn as a row of boxes the way the log draws its lines. A Text nesting
    // coloured Texts truncates as one line in a terminal, but the desktop app wraps each nested piece on its
    // own, lays truncating ones out as blocks of their own, and collapses runs of spaces. So pieces sit `gap`
    // cells apart (a piece's `lead` adds more), each keeps its width, and pieces that don't fit in `room` are
    // left out from the end; or a piece marked `fill` (one span) truncates to what the others leave.
    type Span = { text: string; color?: string; dim?: boolean; bold?: boolean }
    type Piece = { spans: Span[]; lead?: number; fill?: boolean }
    const styleOf = (s: Span) => ({ ...(s.color ? { color: s.color } : {}), ...(s.dim ? { dimColor: true } : {}), ...(s.bold ? { bold: true } : {}) })
    const widthOf = (p: Piece) => p.spans.reduce((n, s) => n + cellWidth(s.text), 0)
    const line = (pieces: (Piece | null)[], room: number, gap = 1, justify?: 'center') => {
      const all = pieces.filter((p): p is Piece => p !== null)
      const shown = all.some(p => p.fill) ? all : all.slice(0, piecesThatFit(all.map(p => ({ width: widthOf(p), lead: p.lead })), room, gap))
      return (
        <Box width={room} columnGap={gap} overflow="hidden" {...(justify ? { justifyContent: justify } : {})}>
          {shown.map(p => {
            const lead = p.lead ? { marginLeft: p.lead } : {}
            if (p.fill && p.spans[0]) {
              return (
                <Text {...styleOf(p.spans[0])} wrap="truncate">
                  {p.spans[0].text}
                </Text>
              )
            }
            return (
              <Box flexShrink={0} {...lead}>
                {p.spans.length === 1 && p.spans[0] ? <Text {...styleOf(p.spans[0])}>{p.spans[0].text}</Text> : <Text>{p.spans.map(s => <Text {...styleOf(s)}>{s.text}</Text>)}</Text>}
              </Box>
            )
          })}
        </Box>
      )
    }

    // ---- main
    const effortN = { low: 1, medium: 2, high: 3, xhigh: 4, max: 4 }[m.effort] ?? 0
    const ctxFill = contextFill(u)
    const ctxGauge = ctxFill.pct !== null ? gauge(ctxFill.pct, 10) : null
    const hasMeter = hasClient && !faulted.has(faultKey(e.surface, 'meter.tsx'))
    const meterColors = { ok: C.gate, mid: C.amber, high: C.warn, faint: C.faint }
    // One counter of the grid: live on a surface that runs the module, drawn once otherwise.
    const meter = (key: string, p: MeterInput) => {
      // Only a countdown or the cache's time left moves between redraws: those tick on the surface.
      if (hasMeter && (p.until !== null || p.drain !== null)) return <els.Client key={key} module="./meter.tsx" width={p.width} height={1} props={{ ...p, now, colors: meterColors }} />
      const mm = meterModel(p, now)
      const color = pctColor(mm.pct, C)
      // Side by side rather than nested: a graphical surface wraps nested pieces and collapses their spaces.
      return (
        <Box width={p.width} columnGap={1} overflow="hidden">
          <Box flexShrink={0}>
            <Text color={color}>{p.icon}</Text>
          </Box>
          <Box flexShrink={0}>
            <Text color={color}>{mm.on}</Text>
            <Text color={C.faint}>{mm.off}</Text>
          </Box>
          <Text wrap="truncate">{mm.text}</Text>
        </Box>
      )
    }
    const limitOfKind = (kind: string) => u.limits.find(l => l.kind === kind)
    const limitMeter = (kind: string, icon: string, isWeekly: boolean, width: number): MeterInput | null => {
      const l = limitOfKind(kind)
      if (!l) return null
      const at = fmtResetAt(l.resetsAt, isWeekly)
      return {
        icon,
        width,
        pct: l.pct,
        text: `${Math.round(l.pct)}%${at ? ` ${at}` : ''}`,
        extra: '',
        until: l.resetsAt ?? null,
        drain: null,
        idle: '',
      }
    }
    // The turn and the permissions sit inside the main box, under a rule, when it is drawn and they have something to show.
    const isMerged = (p: Panel) => panels.includes('main') && panels.includes(p)
    const rule = (key: string, w: number) => (
      <Box key={key} width={w} overflow="hidden">
        {/* A row of dashes reads the same wherever it is cut. */}
        <Text color={C.faint} wrap="truncate-middle">
          {'─'.repeat(Math.max(1, w))}
        </Text>
      </Box>
    )
    // A box of its own, or, inside another, its body in that box's inner width.
    const frame = (isFramed: boolean, w: number) =>
      isFramed ? { borderStyle: 'round' as const, borderColor: C.agent, paddingX: 1, width: w } : { width: w - 4 }
    const mainPanel = (w: number) => {
      const inner = w - 4
      // Two counters a row from 40 cells, one a row below that.
      const isGrid = inner >= 40
      const cellW = isGrid ? Math.floor((inner - 2) / 2) : inner
      const ctxCell: MeterInput | null =
        ctxFill.pct !== null
          ? {
              icon: CTX_ICON,
              width: cellW,
              pct: ctxFill.pct,
              text: `${Math.round(ctxFill.pct)}%`,
              extra: u.tokens !== null ? `${kTokens(u.tokens)}/${kTokens(ctxFill.window)}` : '',
              until: null,
              drain: null,
              idle: '',
            }
          : null
      const cacheCell: MeterInput = {
        icon: CACHE_ICON,
        width: cellW,
        pct: 0,
        text: '--:--',
        extra: '',
        until: null,
        drain: u.lastResponseAt ? { at: u.lastResponseAt, ttlMs: TTL_MS[u.ttl ?? '5m'] } : null,
        idle: 'scaduta',
      }
      const cells: [string, MeterInput | null][] = [
        ['meter-ctx', ctxCell],
        ['meter-cache', cacheCell],
        ['meter-5h', limitMeter('five_hour', ICON_5H, false, cellW)],
        ['meter-7d', limitMeter('seven_day', ICON_7D, true, cellW)],
      ]
      const cellBox = ([key, p]: [string, MeterInput | null]) => (
        <Box width={cellW} flexShrink={0} overflow="hidden">
          {p ? meter(key, p) : <Text color={C.faint}>{key === 'meter-ctx' ? `${CTX_ICON} —` : ''}</Text>}
        </Box>
      )
      const rows = isGrid
        ? [cells.slice(0, 2), cells.slice(2, 4)].filter(r => r.some(([, p]) => p !== null) || r[0]?.[0] === 'meter-ctx')
        : cells.filter(([k, p]) => p !== null || k === 'meter-ctx').map(c => [c])
      const cost = u.costUsd !== null ? fmtUsd(u.costUsd) : ''
      // The compact button is the package 📦, dim while a turn runs; the compaction count follows it as ×N, ~ when estimated.
      const compact = compactCount(u)
      // The clear button, a paintbrush, follows the compact group: a new conversation, as /clear.
      const rightW = cost ? cellWidth(cost) : 0
      const hint = compact ? compactHint(u) : ''
      // The first rule of the box carries the buttons at its right: compact (📦, its count as ×N), clear (🖌️),
      // then the pages: explore 📂, plans 📋, settings 🔧.
      const buttons = (
        <Box key="main-buttons" flexShrink={0} columnGap={1}>
          <Box key="compact-group" flexShrink={0} columnGap={1}>
            <Button key="compact-now-btn" plain dimColor={m.isRunning} label="compatta" onPress={() => compactNow($, m.isRunning)}>
              <Box key="compact-now-box" flexShrink={0}>
                <Text dimColor={m.isRunning}>{COMPACT_ICON}</Text>
              </Box>
            </Button>
            {compact ? (
              // A pointer on the count lights its group: the card below it, drawn by the box.
              <Box key="compact-mark" hover={{ scope: 'compact-hint' }}>
                <Text color={C.amber}>{compact}</Text>
              </Box>
            ) : null}
          </Box>
          <Button key="clear-now-btn" plain dimColor={m.isRunning} label="clear" onPress={() => clearNow($, m.isRunning)}>
            <Box key="clear-now-box" flexShrink={0}>
              <Text dimColor={m.isRunning}>{CLEAR_ICON}</Text>
            </Box>
          </Button>
          {/* The pages as icons: explore a folder, plans a clipboard, settings a wrench. */}
          <Button key="open-explore-btn" plain label="esplora" onPress={() => setPage('esplora')}>
            <Box key="open-explore-box" flexShrink={0}>
              <Text>📂</Text>
            </Box>
          </Button>
          <Button
            key="open-plans-btn"
            plain
            label="piani"
            onPress={async () => {
              await setPage('piani')
              await refreshPlans($).catch(() => undefined)
            }}
          >
            <Box key="open-plans-box" flexShrink={0}>
              <Text>📋</Text>
            </Box>
          </Button>
          <Button key="open-setup-btn" plain label="setup" onPress={() => setPage('setup')}>
            <Box key="open-setup-box" flexShrink={0}>
              <Text>🔧</Text>
            </Box>
          </Button>
        </Box>
      )
      const buttonsRule = (key: string) => (
        <Box key={key} width={inner} columnGap={1}>
          <Box key={`${key}-fill`} flexGrow={1} flexShrink={1} overflow="hidden">
            <Text color={C.faint} wrap="truncate">
              {'─'.repeat(Math.max(1, inner))}
            </Text>
          </Box>
          {buttons}
          <Text color={C.faint}>─</Text>
        </Box>
      )
      const hasReceipt = isMerged('receipt')
      const hintW = Math.min(inner, cellWidth(hint) + 2)
      return (
        <Box flexDirection="column" borderStyle="round" borderColor={C.agent} paddingX={1} width={w}>
          <Box justifyContent="space-between">
            <Text color={C.main} bold wrap="truncate">
              PRINCIPALE · {modelName}
            </Text>
            <Box flexShrink={0} columnGap={1}>
              <Text color={m.isRunning ? C.gate : C.warn}>{m.isRunning ? 'al lavoro' : '○ inattivo'}</Text>
              {spin('spin-main', m.isRunning, C.main)}
            </Box>
          </Box>
          <Box width={inner} justifyContent="space-between">
            {line(
              [
                {
                  spans: [
                    { text: 'sforzo ', dim: true },
                    { text: `${'▮'.repeat(effortN) + '▯'.repeat(4 - effortN)} `, color: C.main },
                    { text: m.effort || '—', color: C.main, bold: true },
                  ],
                },
                m.mode ? { spans: [{ text: `modo ${m.mode}`, dim: true }] } : null,
                { spans: [{ text: `${m.steps} req`, dim: true }] },
              ],
              rightW > 0 ? Math.max(1, inner - rightW - 1) : inner,
              3,
            )}
            {cost ? (
              <Box key="main-cost" flexShrink={0}>
                <Text color={C.text} bold>
                  {cost}
                </Text>
              </Box>
            ) : null}
          </Box>
          {rows.map(r => (
            <Box width={inner} columnGap={2}>
              {r.map(cellBox)}
            </Box>
          ))}
          {/* The turn, now or the last one, under the graphs: no box of its own beside the main one. */}
          {hasReceipt ? [buttonsRule('main-receipt-rule'), receiptPanel(w, false)] : null}
          {/* The last request's speed, on a row of its own once there is one. */}
          {m.speed && inner >= 20 ? (
            <Box key="main-last" width={inner}>
              <Text dimColor wrap="truncate">
                {`ultima req  ${fmtSpeed(m.speed)}`}
              </Text>
            </Box>
          ) : null}
          {/* Which side boxes show: hiding them leaves their rows to the agents. */}
          {hasReceipt ? (
            <Box key="main-panels-rule" width={inner} overflow="hidden">
              {/* A row of dashes reads the same wherever it is cut. */}
              <Text color={C.faint} wrap="truncate-middle">
                {'─'.repeat(Math.max(1, inner))}
              </Text>
            </Box>
          ) : (
            buttonsRule('main-panels-rule')
          )}
          {/* The panels row: a cell per box sharing the width, the whole cell its key, as the permissions
              table's. Four in a row from 40 cells, two rows of two below. A box switched off while its work
              runs turns its spinner at the right of its cell. */}
          {(() => {
            type Which = 'hideSessions' | 'hideLog' | 'hideAgents' | 'hideTasks'
            const defs: { key: string; which: Which; names: string[]; busy?: { on: boolean; color: string } }[] = [
              { key: 'sessions', which: 'hideSessions', names: ['sessioni', 'sess.', 'ses'] },
              { key: 'log', which: 'hideLog', names: ['registro', 'reg.', 'reg'] },
              { key: 'agents', which: 'hideAgents', names: ['agenti', 'ag.', 'ag'], busy: { on: running.length > 0, color: C.agent } },
              { key: 'tasks', which: 'hideTasks', names: ['task', 'bg.', 'bg'], busy: { on: runningTasks.length > 0, color: C.main } },
            ]
            // In the order the boxes stand in the pane.
            const at = (k: string) => {
              const n = cfg.panels.indexOf(k as Panel)
              return n < 0 ? cfg.panels.length : n
            }
            defs.sort((a, b) => at(a.key) - at(b.key))
            const perRow = inner >= 40 ? 4 : 2
            const base = Math.floor(inner / perRow)
            const cell = (d: (typeof defs)[number], i: number) => {
              const col = i % perRow
              const hasSep = col > 0
              // The last cell of a row takes what the division leaves.
              const w = base + (col === perRow - 1 ? inner - base * perRow : 0)
              const off = !!v[d.which]
              const spinning = !!d.busy && off && d.busy.on
              const room = w - (hasSep ? 1 : 0) - 2 - (spinning ? 2 : 0)
              const label = d.names.find(n => cellWidth(n) <= room) ?? d.names[d.names.length - 1]!
              return (
                <Box key={`toggle-${d.key}`} width={w} flexShrink={0}>
                  {hasSep ? <Text color={C.faint}>│</Text> : null}
                  <Button key={`toggle-${d.key}-btn`} plain label={label} onPress={() => togglePanel($, d.which)}>
                    {/* A box shown fills its whole cell, as an open permissions family does; one switched off is plain and dim. */}
                    <Box
                      key={`toggle-${d.key}-box`}
                      width={w - (hasSep ? 1 : 0) - (spinning ? 2 : 0)}
                      paddingX={1}
                      overflow="hidden"
                      {...(off ? {} : { backgroundColor: C.main })}
                    >
                      <Text underline wrap="truncate" {...(off ? { color: C.faint } : { color: 'inverseText', bold: true })}>
                        {label}
                      </Text>
                    </Box>
                  </Button>
                  {/* A Button holds no live drawing: the spinner sits beside it, at the cell's right. */}
                  {spinning && d.busy ? (
                    <Box key={`toggle-${d.key}-spin`} width={2} flexShrink={0}>
                      {spin(`spin-${d.key}-off`, true, d.busy.color)}
                    </Box>
                  ) : null}
                </Box>
              )
            }
            const cells = defs.map(cell)
            return perRow === 4 ? (
              <Box key="main-panels" width={inner}>
                {cells}
              </Box>
            ) : (
              <Box key="main-panels" flexDirection="column" width={inner}>
                <Box key="main-panels-a" width={inner}>
                  {cells.slice(0, 2)}
                </Box>
                <Box key="main-panels-b" width={inner}>
                  {cells.slice(2)}
                </Box>
              </Box>
            )
          })()}
          {/* The permissions in the same box, under a rule, once they have something to show. */}
          {isMerged('gate') ? [rule('main-gate-rule', inner), gatePanel(w, false)] : null}
          {/* One filled row over the title, right above the count: no live counter redraws it, and its own
              background hides what is under it. Last, so it paints over what comes before it. */}
          {compact ? (
            <Box
              position="absolute"
              top={0}
              right={1}
              width={hintW}
              backgroundColor={C.amber}
              paddingX={1}
              display="none"
              hover={{ scope: 'compact-hint', display: 'flex' }}
            >
              <Text color="inverseText" bold wrap="truncate">
                {hint}
              </Text>
            </Box>
          ) : null}
        </Box>
      )
    }

    // ---- architect
    const lastConsult = a.consults[a.consults.length - 1]
    const architectPanel = (w: number) => {
      // Both ends are anchors (the first consult, now): should it run past its box, it asks to lose the middle.
      const tl = consultTimeline(a, now, Math.max(8, w - 4))
      return (
        <Box flexDirection="column" borderStyle="round" borderColor={C.agent} paddingX={1} width={w}>
          <Box justifyContent="space-between">
            <Text color={C.main} bold wrap="truncate">
              {cfg.architectLabel} · {advising ? 'in consulto' : 'reperibile'}
            </Text>
            <Box flexShrink={0} columnGap={1}>
              <Text>
                <Text dimColor>consulti </Text>
                <Text color={C.arch} bold>
                  {a.consults.length}
                </Text>
              </Text>
              {spin('spin-architect', advising, C.arch)}
            </Box>
          </Box>
          <Text color={C.arch} wrap="truncate-middle">
            {tl}
          </Text>
          {lastConsult ? (
            <Text dimColor wrap="truncate">
              {advising
                ? `in consulto dalle ${fmtClock(lastConsult.at)}`
                : `ultimo ${fmtDuration(now - (lastConsult.endAt ?? lastConsult.at))} fa · durata ${fmtDuration((lastConsult.endAt ?? now) - lastConsult.at)}`}
            </Text>
          ) : (
            <Text dimColor>nessun consulto</Text>
          )}
          {cfg.moments ? (
            <Box flexWrap="wrap" columnGap={2}>
              {(['before a plan', 'error repeats', 'before done'] as const).map(mo => {
                const isOn = lastConsult?.moment === mo
                return (
                  <Text color={isOn ? C.arch : C.dim} bold={isOn}>
                    {isOn ? '◆' : '◇'} {MOMENT_IT[mo]}
                  </Text>
                )
              })}
              <Text color={C.faint}>(dedotto)</Text>
            </Box>
          ) : null}
          {a.lastAdvice ? (
            <Text color={C.arch} wrap="truncate">
              » {a.lastAdvice}
            </Text>
          ) : null}
        </Box>
      )
    }

    // ---- gate
    const s = gateSummary(g)
    const verdictColor = (c: Check) =>
      c.verdict === 'rule' ? C.gate : c.verdict === 'cleared' ? C.cleared : c.verdict === 'ask' ? C.amber : C.warn
    const checkMark = (c: Check) => (
      <Text color={verdictColor(c)} dimColor={c.inSubagent}>
        {c.verdict === 'deny' ? '✗' : '■'}
      </Text>
    )
    // The three kinds of check as a table: a cell each, its name on the left and its count on the right.
    // Three columns from 39 cells; below that a row each, the count still at the right. Each cell switches
    // its family's box, as the panels row does its box: shown, the cell is filled in the gate's colour. A
    // check of the family waiting on its answer turns the braille spinner at the right of the cell.
    const gateTable = (inner: number, shown: Bucket[]) => {
      const isRow = inner >= 39
      const cellW = isRow ? Math.floor(inner / 3) : inner
      const cells = (['file', 'shell', 'other'] as const).map((b: Bucket, i) => {
        const tl = g.totals[b]
        const n = tl.rule + tl.ask + tl.cleared + tl.deny
        const isOpen = shown.includes(b)
        const isWaiting = tl.ask > 0
        // As the panels' cells: shown, filled with the theme's main colour; hidden, plain and dim.
        const ink = isOpen ? 'inverseText' : C.faint
        const sep = isRow && i > 0 ? 1 : 0
        return (
          <Box key={`gate-cell-${b}`} width={cellW} flexShrink={0}>
            {sep ? <Text color={C.faint}>│</Text> : null}
            {/* The whole cell is the key: a press anywhere on it shows or hides the family's box. */}
            <Button key={`gate-${b}`} plain label={BUCKET_IT[b]} onPress={() => toggleGate($, b)}>
              <Box
                key={`gate-box-${b}`}
                width={cellW - sep - (isWaiting ? 2 : 0)}
                justifyContent="space-between"
                paddingX={1}
                overflow="hidden"
                {...(isOpen ? { backgroundColor: C.main } : {})}
              >
                <Text color={ink} bold={isOpen} underline wrap="truncate">
                  {BUCKET_IT[b]}
                </Text>
                <Box flexShrink={0}>
                  <Text color={isWaiting && !isOpen ? C.amber : ink} bold={isOpen}>
                    {String(n)}
                  </Text>
                </Box>
              </Box>
            </Button>
            {/* A Button holds no live drawing: the spinner sits beside it, at the cell's right. */}
            {isWaiting ? (
              <Box key={`gate-wait-${b}`} width={2} flexShrink={0} justifyContent="flex-end">
                {spin(`spin-gate-${b}`, true, C.amber)}
              </Box>
            ) : null}
          </Box>
        )
      })
      return (
        <Box key="gate-table" width={inner} flexDirection={isRow ? 'row' : 'column'}>
          {cells}
        </Box>
      )
    }
    const gatePanel = (w: number, isFramed = true) => {
      gateDrawn = true
      const strip = g.recent.slice(-Math.max(8, marksIn(w - 4, isTerminal)))
      // The totals stand where the title was: a column each, short label at the left, value at the right,
      // as the families' table below. Where a column cannot hold its word, the mark alone says which it is.
      const iw = w - 4
      // `tip`: what the column counts in words, shown on the row above while the pointer is on it.
      const sums: { key: string; mark: string; markColor: string; label: string; tip: string; n: number; color?: string }[] = [
        { key: 'rule', mark: '■', markColor: C.gate, label: 'ok', tip: 'consentiti da una regola, senza chiedere', n: s.rule },
        { key: 'cleared', mark: '■', markColor: C.cleared, label: decider, tip: m.mode === 'auto' ? 'decisi dal classificatore della modalità auto' : 'decisi da te, poi eseguiti', n: s.cleared },
        ...(s.ask > 0 ? [{ key: 'ask', mark: '■', markColor: C.amber, label: 'attesa', tip: 'in attesa di risposta', n: s.ask, color: C.amber }] : []),
        { key: 'deny', mark: '✗', markColor: s.deny > 0 ? C.warn : C.dim, label: 'no', tip: 'negati', n: s.deny, ...(s.deny > 0 ? { color: C.warn } : {}) },
        { key: 'total', mark: 'Σ', markColor: C.dim, label: 'tot', tip: 'controlli in tutto', n: s.total },
      ]
      const spinW = 2
      // Each column as wide as its mark, word and value need; the room left shared evenly. Where they do not
      // all fit, the longest words go first, then the columns go to the rows below.
      const needOf = (x: (typeof sums)[number], hasLabel: boolean, sep: number) =>
        sep + 2 + cellWidth(x.mark) + (hasLabel ? 1 + cellWidth(x.label) : 0) + 1 + cellWidth(String(x.n))
      const room = iw - spinW
      let perRow = sums.length
      const labels = sums.map(() => true)
      const fits = () => {
        const rows = Math.ceil(sums.length / perRow)
        return Array.from({ length: rows }, (_, r) => sums.slice(r * perRow, (r + 1) * perRow)).every((row, r) =>
          row.reduce((t, x, j) => t + needOf(x, labels[r * perRow + j]!, j > 0 ? 1 : 0), 0) <= room,
        )
      }
      const byLength = sums.map((x, i) => i).sort((a, b) => cellWidth(sums[b]!.label) - cellWidth(sums[a]!.label))
      while (!fits()) {
        const next = byLength.find(i => labels[i])
        if (next !== undefined) labels[next] = false
        else if (perRow > 1) {
          // One more row, the columns shared out evenly over the rows.
          perRow = Math.ceil(sums.length / (Math.ceil(sums.length / perRow) + 1))
          labels.fill(true)
        } else break
      }
      const widths = sums.map(() => 0)
      for (let r = 0; r * perRow < sums.length; r += 1) {
        const row = sums.slice(r * perRow, (r + 1) * perRow)
        const needs = row.map((x, j) => needOf(x, labels[r * perRow + j]!, j > 0 ? 1 : 0))
        const extra = Math.max(0, room - needs.reduce((t, n) => t + n, 0))
        needs.forEach((n, j) => (widths[r * perRow + j] = n + Math.floor(extra / row.length) + (j === row.length - 1 ? extra % row.length : 0)))
      }
      const sumCell = (x: (typeof sums)[number], i: number) => {
        const sep = i % perRow > 0 ? 1 : 0
        const cw = widths[i]!
        const value = String(x.n)
        const hasLabel = labels[i]!
        return (
          <Box key={`gate-sum-${x.key}`} width={cw} flexShrink={0} hover={{ scope: `gate-tip-${x.key}` }}>
            {sep ? <Text color={C.faint}>│</Text> : null}
            <Box width={cw - sep} justifyContent="space-between" paddingX={1} overflow="hidden">
              <Text>
                <Text color={x.markColor}>{x.mark}</Text>
                {hasLabel ? <Text dimColor>{` ${x.label}`}</Text> : null}
              </Text>
              <Box flexShrink={0}>
                <Text {...(x.color ? { color: x.color } : {})} bold={x.n > 0}>
                  {value}
                </Text>
              </Box>
            </Box>
          </Box>
        )
      }
      return (
        <Box key="gate-body" flexDirection="column" {...frame(isFramed, w)}>
          {Array.from({ length: Math.ceil(sums.length / perRow) }, (_, r) => (
            <Box key={r === 0 ? 'gate-head' : `gate-head-${r}`} width={iw}>
              {sums.slice(r * perRow, (r + 1) * perRow).map((x, j) => sumCell(x, r * perRow + j))}
              <Box key={`gate-head-spin-${r}`} width={spinW} flexShrink={0} justifyContent="flex-end">
                {r === 0 ? spin('spin-gate', m.isRunning, C.main) : null}
              </Box>
              {/* What a column counts, in words, over the row above while the pointer is on the column.
                  Last, so it paints over what comes before it. */}
              {sums.slice(r * perRow, (r + 1) * perRow).map(x => (
                <Box
                  key={`gate-tip-${x.key}`}
                  position="absolute"
                  top={-1}
                  left={0}
                  width={iw}
                  backgroundColor={x.color ?? C.main}
                  paddingX={1}
                  display="none"
                  hover={{ scope: `gate-tip-${x.key}`, display: 'flex' }}
                >
                  <Text color="inverseText" bold wrap="truncate">
                    {`${x.mark} ${x.tip}: ${x.n}`}
                  </Text>
                </Box>
              ))}
            </Box>
          ))}
          {strip.length === 0 ? <Text color={C.faint}>nessun controllo</Text> : markRow(strip.map(checkMark))}
          {/* The families' keys between rules, as the panels' keys in the main box. */}
          {rule('gate-table-rule', w - 4)}
          {gateTable(w - 4, gateShown)}
        </Box>
      )
    }

    // A permissions family in a box of its own, under the box that holds the permissions: its checks,
    // newest on top, each with its verdict; past the rows the layout gives it, the list scrolls.
    const gateBox = (b: Bucket, w: number) => {
      const iw = w - 4
      const all = g.recent.filter(c => c.bucket === b).reverse()
      const n = all.length
      const rows = Math.min(n, alloc.gate[b])
      const top = windowTop(v.gateTop?.[b], n, rows)
      const sc = scroller((y, to) => ({ ...y, gateTop: { ...(y.gateTop ?? {}), [b]: to } }), { head: `gbox-${b}`, cell: `gcheck-${b}` }, top, n, rows, C.gate)
      const waiting = g.totals[b].ask
      const isNarrow = iw < 36
      return (
        <Box key={`gbox-${b}`} flexDirection="column" borderStyle="round" borderColor={C.agent} paddingX={1} width={w}>
          <Box justifyContent="space-between" width={iw}>
            <Text color={C.main} bold wrap="truncate">
              {`${cfg.gateLabel} · ${BUCKET_IT[b].toUpperCase()}${isNarrow ? '' : ` · ${plural(n, 'controllo', 'controlli')}`}`}
            </Text>
            <Box flexShrink={0} columnGap={1}>
              {waiting > 0 ? <Text color={C.amber}>{isNarrow ? `${waiting} att.` : `${waiting} in attesa`}</Text> : null}
              {sc.head}
              {spin(`spin-gbox-${b}`, waiting > 0, C.amber)}
            </Box>
          </Box>
          {n === 0 ? <Text color={C.faint}>nessun controllo</Text> : null}
          {all.slice(top, top + rows).map((c, j) => (
            // The verdict sits in a box of its own width, not padded with spaces, which a graphical surface collapses.
            <Box key={`gcheck-${b}-${c.id}-${j}`} width={iw} columnGap={1} overflow="hidden">
              <Box width={12} flexShrink={0}>
                <Text>
                  <Text color={verdictColor(c)}>{c.verdict === 'deny' ? '✗ ' : '■ '}</Text>
                  <Text color={C.dim}>{c.verdict === 'rule' ? 'consentito' : c.verdict === 'cleared' ? decider : c.verdict === 'ask' ? 'in attesa' : 'negato'}</Text>
                </Text>
              </Box>
              <Text dimColor={c.inSubagent} wrap="truncate">
                {shorten(c.detail, Math.max(10, iw - 14 - (sc.isScroll ? 2 : 0)))}
              </Text>
              {sc.isScroll ? <Box key={`gcheck-gap-${b}-${j}`} flexGrow={1} /> : null}
              {sc.cell(j, `${c.id}-${j}`)}
            </Box>
          ))}
        </Box>
      )
    }

    // ---- agents: cards up to the limit, swimlanes beyond it
    const statusColor = (c: AgentCard) => (c.status === 'failed' ? C.warn : c.status === 'done' ? C.gate : C.agent)
    const glyph = (c: AgentCard) => (c.status === 'running' ? '◐' : c.status === 'done' ? '✓' : c.status === 'failed' ? '✗' : '■')
    const expandOnPress = (id: string) => () =>
      update($, view, x => ({ ...normalize(DEFAULT_VIEW, x), expanded: normalize(DEFAULT_VIEW, x).expanded === id ? null : id }))

    // The agents in a box of their own, titled like the others; what it holds is drawn in its inside width.
    const agentsPanel = (w: number) => (
      <Box key="agents-box" flexDirection="column" borderStyle="round" borderColor={C.agent} paddingX={1} width={w}>
        {agentsBody(w - 4)}
      </Box>
    )
    // Context, tokens sent and tokens received on one row of a card: `🧠45k ↑1.2M ↓69k`, spread over its width.
    // Where the three do not fit, the context goes first.
    const statRow = (c: AgentCard, iw: number) => {
      let parts = [
        { key: 'ctx', text: `${CTX_ICON}${tokShort(c.ctx)}` },
        { key: 'sent', text: `↑${tokShort(c.sent)}` },
        { key: 'out', text: `↓${tokShort(c.out)}` },
      ]
      const width = () => parts.reduce((t, x) => t + cellWidth(x.text), 0) + parts.length - 1
      while (parts.length > 1 && width() > iw) parts = parts.slice(1)
      return (
        <Box key={`card-stats-${c.id}`} width={iw} justifyContent="space-between">
          {parts.map(x => (
            <Text key={`card-${x.key}-${c.id}`} dimColor>
              {x.text}
            </Text>
          ))}
        </Box>
      )
    }
    // The agent's detail: the three values as cells with their names, a rule between; without the names
    // where those do not fit, and in a narrow pane without the context, then the tokens sent.
    const statCells = (c: AgentCard, iw: number) => {
      const named = [
        { key: 'ctx', icon: CTX_ICON, value: tok1(c.ctx), name: 'contesto' },
        { key: 'sent', icon: '↑', value: tok1(c.sent), name: 'inviati' },
        { key: 'out', icon: '↓', value: tok1(c.out), name: 'ricevuti' },
      ]
      // Each cell and the ` │ ` between: with names, without, then the context and the tokens sent dropped.
      const need = (xs: typeof named, names: boolean) => xs.reduce((t, x) => t + cellWidth(`${x.icon} ${names ? `${x.value} ${x.name}` : x.value}`), 0) + (xs.length - 1) * 3
      const hasNames = need(named, true) <= iw
      let shown = named
      while (!hasNames && shown.length > 1 && need(shown, false) > iw) shown = shown.slice(1)
      return (
        <Box key={`expanded-stats-${c.id}`} width={iw} columnGap={1}>
          {shown.map((x, i) => (
            <Box key={`expanded-${x.key}-${c.id}`} flexShrink={0} columnGap={1}>
              {i > 0 ? <Text color={C.faint}>│</Text> : null}
              <Text>
                <Text>{`${x.icon} `}</Text>
                <Text dimColor>{hasNames ? `${x.value} ${x.name}` : x.value}</Text>
              </Text>
            </Box>
          ))}
        </Box>
      )
    }
    const agentsBody = (w: number) => {
      // Cards need 20 columns each; when the pane can't hold the limit, lanes take over.
      const fit = cardsFit(w, cfg.maxCards)
      const useLanes = cards.length > fit
      const isNarrow = w < 40
      // As lanes, a window of the rows the other boxes leave; past it the lanes scroll.
      const n = cards.length
      const rows = Math.min(n, alloc.lane)
      const top = laneTop(v.agentsTop, n, rows)
      const isScroll = useLanes && n > rows
      const scrollBy = (by: number) => () =>
        update($, view, x => {
          const y = normalize(DEFAULT_VIEW, x)
          return { ...y, agentsTop: laneScroll(y.agentsTop, by, n, rows) }
        })
      const jumpTo = (cell: number) => () =>
        update($, view, x => {
          const t = trackTop(cell, n, rows)
          return { ...normalize(DEFAULT_VIEW, x), agentsTop: t >= n - rows ? null : t }
        })
      const header = (
        <Box justifyContent="space-between" width={w}>
          <Text color={C.main} bold wrap="truncate">
            {isNarrow ? `AGENTI · ${running.length}/${cards.length}` : `AGENTI · ${running.length} in corso · ${cards.length} totali`}
          </Text>
          {/* Like the main and permissions boxes: the braille spinner in the inside top-right corner, turning while an agent runs. */}
          <Box flexShrink={0} columnGap={1}>
            {isScroll ? (
              <Box key="agents-scroll" flexShrink={0} columnGap={1}>
                <Text color={C.faint}>{`${top + 1}-${top + rows}/${n}`}</Text>
                <Button key="agents-up" plain dimColor={top === 0} label="▲" onPress={scrollBy(-Math.max(1, rows - 1))} />
                <Button key="agents-down" plain dimColor={top + rows >= n} label="▼" onPress={scrollBy(Math.max(1, rows - 1))} />
              </Box>
            ) : null}
            {cards.length > 0 && !useLanes ? <Text color={C.faint}>{`1-${Math.min(fit, 9)}${isNarrow ? '' : ' espandi'}`}</Text> : null}
            {lp.length > 0 ? (
              <Text key="agents-loops" color={C.faint}>
                {`cicli ${lp.length}`}
              </Text>
            ) : null}
            {spin('spin-agents', running.length > 0, C.agent)}
          </Box>
        </Box>
      )
      if (cards.length === 0) {
        return (
          <Box flexDirection="column" width={w}>
            {header}
            <Text color={C.faint}>nessun subagente</Text>
          </Box>
        )
      }
      if (useLanes) {
        agentsDrawn = { n, rows }
        // A lane is the agent's task, then context, tokens sent and tokens received in columns of their own,
        // the clock in a fixed five-column cell and one status cell: the spinner while the agent runs, its
        // mark once it ended. The task takes every column the others leave; when it would fall under 12,
        // the context goes first, then the tokens sent, then the clock.
        // A scrolling window keeps two columns at the right for its scrollbar.
        const CLOCK_W = 5
        const shownCards = cards.slice(top, top + rows)
        // Each column is its icon at the left and the count right-aligned, so the icons stand in one column.
        const started = shownCards.filter(c => c.steps > 0)
        const all = [
          { key: 'ctx', icon: CTX_ICON, value: (c: AgentCard) => tok1(c.ctx) },
          { key: 'sent', icon: '↑', value: (c: AgentCard) => tok1(c.sent) },
          { key: 'out', icon: '↓', value: (c: AgentCard) => tok1(c.out) },
        ].map(x => ({ ...x, w: started.length === 0 ? 0 : cellWidth(x.icon) + 1 + Math.max(...started.map(c => cellWidth(x.value(c)))) }))
        const fixed = 1 + 1 + (isScroll ? 2 : 0)
        let cols = all.filter(x => x.w > 0)
        let hasClock = true
        const hasStart = shownCards.some(c => c.steps === 0)
        const statsW = () => Math.max(cols.reduce((t, x) => t + x.w + 1, 0) - 1, hasStart ? cellWidth('avvio…') : 0, 0)
        const room = () => w - fixed - (hasClock ? CLOCK_W + 1 : 0) - (statsW() > 0 ? statsW() + 1 : 0)
        if (room() < 12) cols = cols.filter(x => x.key !== 'ctx')
        if (room() < 12) cols = cols.filter(x => x.key !== 'sent')
        if (room() < 12) hasClock = false
        const sw = statsW()
        const labelW = Math.max(4, w - fixed - (hasClock ? CLOCK_W + 1 : 0) - (sw > 0 ? sw + 1 : 0))
        const thumb = isScroll ? scrollThumb(top, n, rows) : null
        return (
          <Box flexDirection="column" width={w}>
            {header}
            {shownCards.map((c, j) => {
              const isViewed = viewed === c.id
              return (
                <Box columnGap={1} width={w}>
                  {/* The lane open below is its task in bold, in the agents' colour. */}
                  <Box width={labelW} flexShrink={0}>
                    <Button key={`card-${c.id}`} plain onPress={expandOnPress(c.id)}>
                      <Text underline bold={isViewed} {...(isViewed ? { color: C.agent } : {})}>
                        {shorten(cardTitle(c), labelW - 3)}
                      </Text>
                    </Button>
                  </Box>
                  {sw > 0 ? (
                    <Box key={`lane-stats-${c.id}`} width={sw} flexShrink={0} justifyContent="flex-end" columnGap={1}>
                      {c.steps > 0 ? (
                        cols.map(x => (
                          <Box key={`lane-${x.key}-${c.id}`} width={x.w} flexShrink={0} justifyContent="space-between">
                            <Text>{x.icon}</Text>
                            <Text dimColor>{x.value(c)}</Text>
                          </Box>
                        ))
                      ) : (
                        <Text color={C.faint}>avvio…</Text>
                      )}
                    </Box>
                  ) : null}
                  {hasClock ? (
                    <Box key={`lane-clock-cell-${c.id}`} width={CLOCK_W} flexShrink={0} justifyContent="flex-end">
                      {clock(`lane-clock-${c.id}`, c.spawnedAt, c.endedAt, C.dim)}
                    </Box>
                  ) : null}
                  {/* After the time, the braille spinner while the agent runs, its mark once it ended. */}
                  {c.status === 'running' ? (
                    spin(`spin-lane-${c.id}`, true, C.agent)
                  ) : (
                    <Box key={`lane-mark-${c.id}`} width={1} flexShrink={0}>
                      <Text color={statusColor(c)}>{glyph(c)}</Text>
                    </Box>
                  )}
                  {isScroll ? (
                    <Box key={`lane-sb-${c.id}`} flexGrow={1} justifyContent="flex-end">
                      {/* The scrollbar: a click on a cell of the track brings the window to that point of the list. */}
                      <Button key={`lane-track-${j}`} plain onPress={jumpTo(j)}>
                        <Text color={thumb && j >= thumb.start && j < thumb.start + thumb.size ? C.agent : C.faint}>
                          {thumb && j >= thumb.start && j < thumb.start + thumb.size ? '┃' : '│'}
                        </Text>
                      </Button>
                    </Box>
                  ) : null}
                </Box>
              )
            })}
          </Box>
        )
      }
      const shown = cards.slice(-fit)
      cardsDrawn = shown.map(c => c.id)
      const cardW = Math.max(20, Math.floor((w - (shown.length - 1)) / shown.length))
      return (
        <Box flexDirection="column" width={w}>
          {header}
          <Box columnGap={1}>
            {shown.map((c, i) => {
              const isViewed = viewed === c.id
              return (
                <Box
                  flexDirection="column"
                  borderStyle="round"
                  borderColor={C.agent}
                  width={cardW}
                  paddingX={1}
                >
                  {/* Row 1: the agent's number on the left; on the right the time it has run, then the braille spinner while it runs, its mark once it ended. */}
                  <Box key={`card-head-${c.id}`} width={cardW - 4} justifyContent="space-between">
                    <Text color={c.lastStop === 'max_tokens' ? C.warn : statusColor(c)} bold>{`#${i + 1}`}</Text>
                    <Box flexShrink={0} columnGap={1}>
                      <Text>{TIME_ICON}</Text>
                      {clock(`card-clock-${c.id}`, c.spawnedAt, c.endedAt, C.dim)}
                      {c.status === 'running' ? spin(`spin-card-${c.id}`, true, C.agent) : <Text color={statusColor(c)}>{glyph(c)}</Text>}
                    </Box>
                  </Box>
                  {/* Row 2: the description, the key that expands the card. */}
                  <Button key={`card-${c.id}`} plain label={shorten(cardTitle(c), cardW - 4)} onPress={expandOnPress(c.id)} />
                  {/* Row 3: context, tokens sent, tokens received. */}
                  {c.steps > 0 ? statRow(c, cardW - 4) : <Text dimColor>avvio…</Text>}
                </Box>
              )
            })}
          </Box>
        </Box>
      )
    }

    const expandedCard = cards.find(c => c.id === v.expanded)
    const expandedPanel = (w: number) =>
      expandedCard ? (
        <Box flexDirection="column" borderStyle="round" borderColor={C.agent} paddingX={1} width={w}>
          <Text bold wrap="wrap">
            {expandedCard.description || expandedCard.type}
          </Text>
          <Text dimColor wrap="truncate">{`${expandedCard.type} · ${prettyModel(expandedCard.model)} · ${STATUS_IT[expandedCard.status]} · ${expandedCard.steps} passi`}</Text>
          {/* The agent's own transcript in the main view, as Claude Code's tasks list opens it, and the way back. */}
          {viewed === expandedCard.id ? (
            <Button key={`agent-back-${expandedCard.id}`} plain label={w < 32 ? '↩ sessione' : '↩ torna alla sessione'} onPress={() => $.ui.view({})} />
          ) : (
            <Button key={`agent-open-${expandedCard.id}`} plain label={w < 32 ? '↗ trascrizione' : '↗ apri la trascrizione'} onPress={() => $.ui.view({ agentId: expandedCard.id })} />
          )}
          {/* Context, tokens sent and received, by name. */}
          {expandedCard.steps > 0 ? statCells(expandedCard, w - 4) : null}
          {expandedCard.tools.length === 0 ? <Text color={C.faint}>nessuna chiamata</Text> : null}
          {expandedCard.tools.map(n => (
            <Text color={n.isError ? C.warn : C.text} wrap="truncate">
              {`${n.isError ? '✗' : '·'} ${n.text}`}
            </Text>
          ))}
          {expandedCard.answer ? (
            <Text dimColor wrap="wrap">
              {`» ${shorten(expandedCard.answer, 240)}`}
            </Text>
          ) : null}
        </Box>
      ) : null

    // The rows each list shows: set by the layout further down, read by the boxes as they draw.
    const alloc = { lane: 0, task: 0, sess: 0, log: 0, gate: { file: 0, shell: 0, other: 0 } as Record<Bucket, number> }

    // ---- a list that scrolls in its box: where it stands and the arrows in the header, a scrollbar at the
    // right of each row whose cells, pressed, bring the window to that point of the list.
    const scroller = (which: 'tasksTop' | 'sessionsTop' | 'logTop' | ((y: View, to: number) => View), keys: { head: string; cell: string }, top: number, n: number, rows: number, color: string) => {
      const isScroll = n > rows
      const thumb = isScroll ? scrollThumb(top, n, rows) : null
      const moveTo = (to: number) => () =>
        update($, view, x => {
          const y = normalize(DEFAULT_VIEW, x)
          const at = windowTop(to, n, rows)
          return typeof which === 'function' ? which(y, at) : { ...y, [which]: at }
        })
      const step = Math.max(1, rows - 1)
      const head = isScroll ? (
        <Box key={`${keys.head}-scroll`} flexShrink={0} columnGap={1}>
          <Text color={C.faint}>{`${top + 1}-${top + rows}/${n}`}</Text>
          <Button key={`${keys.head}-up`} plain dimColor={top === 0} label="▲" onPress={moveTo(top - step)} />
          <Button key={`${keys.head}-down`} plain dimColor={top + rows >= n} label="▼" onPress={moveTo(top + step)} />
        </Box>
      ) : null
      const isThumb = (j: number) => !!thumb && j >= thumb.start && j < thumb.start + thumb.size
      const cell = (j: number, id: string) =>
        isScroll ? (
          <Box key={`${keys.cell}-sb-${id}`} width={1} flexShrink={0}>
            <Button key={`${keys.cell}-track-${j}`} plain onPress={moveTo(trackTop(j, n, rows))}>
              <Text color={isThumb(j) ? color : C.faint}>{isThumb(j) ? '┃' : '│'}</Text>
            </Button>
          </Box>
        ) : null
      return { isScroll, head, cell }
    }

    // ---- background tasks: shells sent to the background, monitors, workflows
    const runningTasks = tk.filter(x => x.status === 'running')
    const tasksPanel = (w: number) => {
      const iw = w - 4
      // The running ones first, then the latest that ended; a window of the rows the layout gives the box,
      // past it the list scrolls.
      const all = [...runningTasks, ...tk.filter(x => x.status !== 'running').reverse()]
      const n = all.length
      const rows = Math.min(n, alloc.task)
      const top = windowTop(v.tasksTop, n, rows)
      const shown = all.slice(top, top + rows)
      const sc = scroller('tasksTop', { head: 'tasks', cell: 'task' }, top, n, rows, C.main)
      const kindTag = (x: BgTask) => (x.kind === 'shell' ? 'sh' : x.kind === 'monitor' ? 'mon' : 'wf')
      const mark = (x: BgTask) =>
        x.status === 'running' ? { g: '◐', c: C.main } : x.status === 'completed' ? { g: '✓', c: C.gate } : x.status === 'killed' ? { g: '■', c: C.dim } : { g: '✗', c: C.warn }
      return (
        <Box key="tasks-box" flexDirection="column" borderStyle="round" borderColor={C.agent} paddingX={1} width={w}>
          <Box justifyContent="space-between" width={iw}>
            <Text color={C.main} bold wrap="truncate">
              {iw < 36 ? `TASK · ${runningTasks.length}/${tk.length}` : `TASK IN BACKGROUND · ${runningTasks.length} in corso`}
            </Text>
            <Box flexShrink={0} columnGap={1}>
              {sc.head}
              {spin('spin-tasks', runningTasks.length > 0, C.main)}
            </Box>
          </Box>
          {shown.map((x, j) => {
            const mk = mark(x)
            return (
              <Box key={`task-${x.id}`} columnGap={1} width={iw} overflow="hidden">
                <Box width={3} flexShrink={0}>
                  <Text color={C.faint}>{kindTag(x)}</Text>
                </Box>
                <Box flexGrow={1} flexShrink={1} overflow="hidden">
                  <Text color={x.status === 'running' ? C.text : C.dim} wrap="truncate">
                    {x.label || x.id}
                  </Text>
                </Box>
                <Box key={`task-clock-cell-${x.id}`} width={5} flexShrink={0} justifyContent="flex-end">
                  {clock(`task-clock-${x.id}`, x.startedAt, x.endedAt, C.dim)}
                </Box>
                {/* After the time, the braille spinner while the task runs, its mark once it ended. */}
                {x.status === 'running' ? (
                  spin(`spin-task-${x.id}`, true, C.main)
                ) : (
                  <Box key={`task-mark-${x.id}`} width={1} flexShrink={0}>
                    <Text color={mk.c}>{mk.g}</Text>
                  </Box>
                )}
                {sc.cell(j, x.id)}
              </Box>
            )
          })}
        </Box>
      )
    }

    // ---- other loops (workflow agents, forks): ids that match no card
    const loopsPanel = (w: number) => {
      if (lp.length === 0) return null
      const active = lp.filter(l => isLoopActive(l, now)).length
      const dots = lp.slice(-Math.max(4, marksIn(w - 42, isTerminal)))
      const isNarrow = w < 40
      // A row in its column's frame: the frame's inside width.
      return (
        <Box width={w - 4} columnGap={1} overflow="hidden">
          <Text bold>{isNarrow ? 'cicli' : 'altri cicli'}</Text>
          <Text dimColor>{isNarrow ? `${lp.length} · ${active} attivi` : `${lp.length} visti · ${active} attivi`}</Text>
          {markRow(
            dots.map(l => (
              <Text color={isLoopActive(l, now) ? C.agent : l.isDone ? C.dim : C.faint}>{isLoopActive(l, now) ? '●' : l.isDone ? '✓' : '○'}</Text>
            )),
            1,
          )}
        </Box>
      )
    }

    // ---- receipt: the turn now, or the last one
    const receiptPanel = (w: number, isFramed = true) => {
      const isReview = t.isReviewing
      return (
        <Box key="receipt-body" flexDirection="column" {...frame(isFramed, w)}>
          {m.isRunning ? (
            <Box width={w - 4} columnGap={1} overflow="hidden">
              <Text color={C.main} wrap="truncate">{`◐ ${modelName.toLowerCase()} · turno`}</Text>
              <Box flexShrink={0}>{clock('turn-clock', t.startedAt, null, C.main)}</Box>
              {w >= 60 ? <Text dimColor wrap="truncate">{`· ${plural(t.edits, 'modifica', 'modifiche')} · ${plural(t.errors, 'errore', 'errori')}`}</Text> : null}
            </Box>
          ) : r ? (
            line(
              [
                { spans: [{ text: r.reason === 'answer' ? '✓' : '✗', color: r.reason === 'answer' ? C.gate : C.warn }] },
                {
                  spans: [{ text: `ultimo turno ${fmtDuration(r.durationMs)} · ${plural(r.agents, 'agente', 'agenti')} · ${plural(r.edits, 'modifica', 'modifiche')} · ${plural(r.errors, 'errore', 'errori')}` }],
                  fill: true,
                },
                r.costDelta !== null ? { spans: [{ text: `· +${fmtUsd(r.costDelta)}`, color: C.main }] } : null,
              ],
              w - 4,
            )
          ) : (
            <Text color={C.faint}>nessun turno concluso</Text>
          )}
          {isReview ? (
            <Text color={C.arch} wrap="wrap">
              {`${cfg.architectLabel.toLowerCase()} rivede prima della fine (dedotto)`}
            </Text>
          ) : null}
        </Box>
      )
    }

    // ---- artifacts published in this session: the link opens in the browser
    const previewsPanel = (w: number) => (
      <Box flexDirection="column" borderStyle="round" borderColor={C.agent} paddingX={1} width={w}>
        <Box justifyContent="space-between">
          <Text color={C.main} bold wrap="truncate">
            anteprime
          </Text>
          <Box flexShrink={0}>
            <Button key="previews-auto" plain dimColor={!pvAuto} label={pvAuto ? '● apri subito' : '○ apri subito'} onPress={() => setPreviewAuto($, !pvAuto)} />
          </Box>
        </Box>
        {pv.map((x, i) => (
          <Box key={`preview-row-${i}`} width={w - 4} columnGap={1} overflow="hidden">
            <Box flexShrink={0}>
              <Text color={C.faint}>{fmtClock(x.at)}</Text>
            </Box>
            <Box flexGrow={1} overflow="hidden">
              <Link href={x.url} label={shorten(x.title, Math.max(6, w - 4 - 6 - 8))} />
            </Box>
            <Box flexShrink={0}>
              <Button key={`preview-open-${i}`} plain label="↗ apri" onPress={() => tryOpen($, x.url)} />
            </Box>
          </Box>
        ))}
      </Box>
    )

    // ---- saved sessions of this project: a press resumes one, as /resume does; past the rows the layout
    // gives the box, the list scrolls.
    const sessionsPanel = (w: number) => {
      const iw = w - 4
      const n = ss.length
      const rows = Math.min(n, alloc.sess)
      const top = windowTop(v.sessionsTop, n, rows)
      const sc = scroller('sessionsTop', { head: 'sessions', cell: 'session' }, top, n, rows, C.agent)
      const whenW = iw >= 40 ? 11 : 5
      return (
        <Box flexDirection="column" borderStyle="round" borderColor={C.agent} paddingX={1} width={w}>
          <Box justifyContent="space-between" width={iw}>
            <Text color={C.main} bold wrap="truncate">
              SESSIONI
            </Text>
            <Box flexShrink={0} columnGap={1}>
              {sc.head}
              <Button key="sessions-refresh" plain label="🔄" dimColor onPress={() => refreshSessions($)} />
            </Box>
          </Box>
          {ss.slice(top, top + rows).map((x, j) => (
            <Box key={`session-row-${x.id}`} width={iw} columnGap={1} overflow="hidden">
              <Box width={whenW} flexShrink={0}>
                <Text color={C.faint}>{iw >= 40 ? fmtWhen(x.mtimeMs) : fmtWhen(x.mtimeMs).slice(0, 5)}</Text>
              </Box>
              <Box flexGrow={1} flexShrink={1} overflow="hidden">
                <Button
                  key={`session-${x.id}`}
                  plain
                  label={shorten(`⟲ ${x.title}`, Math.max(6, iw - whenW - 1 - (sc.isScroll ? 2 : 0)))}
                  onPress={async () => {
                    $.ui.toast(await resumeSession($, x.id))
                  }}
                />
              </Box>
              {sc.cell(j, x.id)}
            </Box>
          ))}
        </Box>
      )
    }

    // ---- the rows of the boxes whose lists scroll: the agents' lanes, the background tasks, the saved
    // sessions and the log share what the other boxes leave. Each has at least its least, then a box that
    // holds little leaves the rest to the others; a box switched off leaves its rows to those still open.
    // The header, its gap on a graphical surface and the main box with the architect and the gate stand
    // apart from them: one above the other in a column, or the left column when side by side.
    const bodyRows = e.props.scroll?.bodyRows ?? e.viewport?.rows ?? 40
    const allLines = viewed ? lines.filter(l => l.agentId === viewed) : lines
    const nLines = allLines.length
    const isLanes = cards.length > cardsFit((isWide ? colW : W) - 4, cfg.maxCards)
    const hasAgents = !v.hideAgents && cards.length > 0
    const hasTasks = tk.length > 0 && !v.hideTasks
    const hasSess = ss.length > 0 && !v.hideSessions
    const hasLog = !v.hideLog
    const headAll = headRows + headGap
    // The permissions families shown as boxes stand under the box that holds the permissions: in the left
    // column when side by side.
    const gateBoxes = panels.includes('gate') ? gateShown : []
    const gateWants = gateBoxes.map(b => ({ want: Math.max(1, g.recent.filter(c => c.bucket === b).length), min: 3 }))
    const rightWants = [
      { want: hasAgents && isLanes ? cards.length : 0, min: 3 },
      { want: hasTasks ? tk.length : 0, min: 3 },
      { want: hasSess ? ss.length : 0, min: 3 },
    ]
    const logWant = { want: hasLog ? Math.max(1, nLines) : 0, min: 4 }
    // The log, newest on top, its whole history kept: a window of its rows, past it the lines scroll.
    const logView = () => {
      const rows = Math.min(nLines, alloc.log)
      const top = windowTop(v.logTop, nLines, rows)
      return { rows, top, shown: [...allLines].reverse().slice(top, top + rows), sc: scroller('logTop', { head: 'log', cell: 'log' }, top, nLines, rows, C.agent) }
    }
    const colorOf = (l: LogLine) =>
      l.kind === 'error' ? C.warn : l.kind === 'consult' ? C.arch : l.who === WHO_MAIN ? C.main : l.who === WHO_GATE ? C.gate : l.who === WHO_YOU ? C.text : C.agent
    // Below 40 columns a line keeps its minute, not its second, and a shorter name.
    const logRow = (w: number, logSc: ReturnType<typeof scroller>) => (l: LogLine, i: number) => (
      <Box key={`log-${i}`} width={w - 4} overflow="hidden">
        <Box width={w < 40 ? 6 : 9} flexShrink={0}>
          <Text color={C.faint}>{w < 40 ? fmtClock(l.at).slice(0, 5) : fmtClock(l.at)}</Text>
        </Box>
        <Box width={w < 40 ? 9 : 13} flexShrink={0}>
          <Text color={colorOf(l)} bold wrap="truncate">
            {l.who}
          </Text>
        </Box>
        <Text color={l.kind === 'error' ? C.warn : C.text} wrap="truncate">
          {l.text}
        </Text>
        {logSc.isScroll ? <Box key={`log-gap-${i}`} flexGrow={1} /> : null}
        {logSc.cell(i, String(i))}
      </Box>
    )
    const logPanel = (w: number) => {
      const lv = logView()
      logDrawn = { n: nLines, rows: lv.rows }
      return (
        <Box flexDirection="column" borderStyle="round" borderColor={C.agent} paddingX={1} width={w}>
          <Box justifyContent="space-between" width={w - 4}>
            <Text color={C.main} bold wrap="truncate">
              {viewed ? 'REGISTRO SESSIONE · QUESTO AGENTE' : 'REGISTRO SESSIONE'}
            </Text>
            {lv.sc.head}
          </Box>
          {nLines === 0 ? <Text color={C.faint}>ancora niente</Text> : null}
          {lv.shown.map(logRow(w, lv.sc))}
        </Box>
      )
    }

    const draw = (p: Panel, w: number) =>
      p === 'main'
        ? mainPanel(w)
        : p === 'architect'
          ? architectPanel(w)
          : p === 'gate'
            ? isMerged('gate') ? null : gatePanel(w)
            : p === 'agents'
              ? agentsPanel(w)
              : p === 'tasks'
                ? tasksPanel(w)
              : p === 'loops'
                ? loopsPanel(w)
                : p === 'receipt'
                  ? isMerged('receipt') ? null : receiptPanel(w)
                  : p === 'previews'
                    ? previewsPanel(w)
                    : p === 'sessions'
                      ? sessionsPanel(w)
                      : logPanel(w)

    // ---- the boxes of a column share one frame: its top edge carries the first box's title, and where two
    // boxes meet one divider row carries the next one's title (`├── AGENTI ─── ▲ ▼ ──┤`). Each panel still
    // draws its own box, its title row first; the frame takes the box apart into that title and what follows.
    // The frame is drawn, not a Box border: a terminal paints a border over what a box holds, so a title
    // laid on it would be lost. Its edges are rows of their own and its sides two columns laid over its
    // whole height, under the rows that come after them.
    const bar = (key: string, title: unknown, isTop: boolean, w: number) => {
      const [left, ...rest0] = title ? kidsOf(title) : []
      // On the edge a spinner's cell that stands still would read as a hole: it goes, and so does a group
      // left with nothing in it.
      const rest = rest0.map(pruneIdle).filter(x => x !== null)
      const gap = w >= 26 ? 1 : 0
      const capL = isTop ? '╭─' : '├─'
      const capR = isTop ? '─╮' : '─┤'
      // The dashes between fill exactly what the rest leaves: a text cut to fit would end in `…`.
      const pieces = 2 + (left ? 1 : 0) + 1 + rest.length
      const used = 4 + (left ? drawnWidth(left) : 0) + rest.reduce<number>((t, x) => t + drawnWidth(x), 0) + gap * (pieces - 1)
      const fill = Math.max(1, w - used)
      return (
        <Box key={key} width={w} height={1} columnGap={gap}>
          <Text color={C.agent}>{capL}</Text>
          {left as RenderChildren}
          <Box key={`${key}-fill`} width={fill} flexShrink={1} overflow="hidden">
            <Text color={C.agent}>{'─'.repeat(fill)}</Text>
          </Box>
          {rest as RenderChildren}
          <Text color={C.agent}>{capR}</Text>
        </Box>
      )
    }
    // A side of the frame: a column of `│` over the frame's height between its edges, cut where it ends.
    const side = (key: string, at: 'left' | 'right') => (
      <Box key={key} position="absolute" {...(at === 'left' ? { left: 0 } : { right: 0 })} top={1} bottom={1} width={1} overflow="hidden">
        <Text color={C.agent}>{Array.from({ length: 200 }, () => '│').join('\n')}</Text>
      </Box>
    )
    type Kind = 'titled' | 'nested' | 'plain'
    const frameOf = (key: string, ps: Panel[], w: number) => {
      const secs: { el: unknown; kind: Kind }[] = []
      for (const p of ps) {
        const el = draw(p, w)
        if (el) secs.push({ el, kind: p === 'agents' ? 'nested' : p === 'loops' || p === 'receipt' ? 'plain' : 'titled' })
        if (p === 'agents' && expandedCard) secs.push({ el: expandedPanel(w), kind: 'plain' })
        // The permissions families' boxes, under the box that holds the permissions.
        if (p === (isMerged('gate') ? 'main' : 'gate') && panels.includes('gate')) for (const b of gateShown) secs.push({ el: gateBox(b, w), kind: 'titled' })
      }
      if (secs.length === 0) return null
      const rows = secs.flatMap((x, i) => {
        // A box drawn without a frame of its own (the loops' row) is its own body.
        const own = (x.el as { props?: { borderStyle?: unknown } }).props?.borderStyle ? kidsOf(x.el) : [x.el]
        const kids = x.kind === 'nested' ? kidsOf(own[0]) : own
        const hasTitle = x.kind !== 'plain'
        const body = (hasTitle ? kids.slice(1) : kids).map((el, j) => (
          // What a box holds, a cell in from each side, as inside its own frame.
          <Box key={`${key}-in-${i}-${j}`} paddingX={2} width={w}>
            {el as RenderChildren}
          </Box>
        ))
        // The box's own key goes to its title row, so the box can still be found by it.
        const ownKey = (x.el as { props?: { key?: unknown } }).props?.key
        return [bar(typeof ownKey === 'string' ? ownKey : `${key}-bar-${i}`, hasTitle ? kids[0] : null, i === 0, w), ...body]
      })
      return (
        <Box key={key} flexDirection="column" width={w}>
          {side(`${key}-side-l`, 'left')}
          {side(`${key}-side-r`, 'right')}
          {rows as RenderChildren}
          <Text color={C.agent}>{`╰${'─'.repeat(Math.max(0, w - 2))}╯`}</Text>
        </Box>
      )
    }
    const leftPs = isWide ? panels.filter(p => p === 'main' || p === 'architect' || p === 'gate') : panels
    const rightPs = isWide ? panels.filter(p => p === 'agents' || p === 'tasks' || p === 'loops' || p === 'receipt' || p === 'previews' || p === 'sessions') : []
    const frames = () => ({
      left: frameOf('frame-left', leftPs, isWide ? colW : W),
      right: isWide ? frameOf('frame-right', rightPs, colW) : null,
      log: isWide && panels.includes('log') ? frameOf('frame-log', ['log'], W) : null,
    })
    // The rows each list gets, measured: the frames drawn first with every list empty, then what the pane
    // leaves is shared among the lists (each its least, then evenly), and the frames drawn again with them.
    const f0 = frames()
    const hOf = (x: unknown, w: number) => (x ? rowsOf(x, w) : 0)
    let rightN: number[]
    let gateRows: number[]
    let logN: number
    if (isWide) {
      // Side by side the log runs under both columns. It takes the share it would have in the column
      // shorter of room; each column then shares among its own boxes what the log leaves.
      const room = bodyRows - headAll - hOf(f0.log, W)
      const L0 = hOf(f0.left, colW)
      const R0 = hOf(f0.right, colW)
      logN = hasLog && panels.includes('log') ? Math.min(shareRows(room - L0, [...gateWants, logWant]).slice(-1)[0]!, shareRows(room - R0, [...rightWants, logWant]).slice(-1)[0]!) : 0
      gateRows = shareRows(room - L0 - logN, gateWants)
      rightN = shareRows(room - R0 - logN, rightWants)
    } else {
      const all = shareRows(bodyRows - headAll - hOf(f0.left, W), [...rightWants, ...gateWants, logWant])
      rightN = all.slice(0, 3)
      gateRows = all.slice(3, 3 + gateWants.length)
      logN = all.slice(-1)[0]!
    }
    alloc.lane = rightN[0] ?? 0
    alloc.task = rightN[1] ?? 0
    alloc.sess = rightN[2] ?? 0
    alloc.log = logN
    gateBoxes.forEach((b, i) => (alloc.gate[b] = gateRows[i] ?? 0))
    const fr = frames()

    // Desktop draws the agents' time axis as SVG under the panels.
    const svgLanes =
      e.surface !== 'terminal' && cards.length > 0 && !v.hideAgents
        ? (() => {
            const { Svg } = $.ui.resolve(e)
            const rowH = 18
            const pxW = 520
            const geo = lanes(cards.slice(-10), now, 100)
            const rects = cards
              .slice(-10)
              .map((c, i) => {
                const gm = geo[i]
                const x = 150 + ((gm?.before ?? 0) / 100) * (pxW - 160)
                const wpx = Math.max(3, ((gm?.bar ?? 1) / 100) * (pxW - 160))
                const fill = c.status === 'running' ? SVG_COLORS.running : c.status === 'done' ? SVG_COLORS.done : c.status === 'failed' ? SVG_COLORS.failed : SVG_COLORS.other
                const label = shorten(cardTitle(c), 22).replace(/[<&>]/g, '')
                return `<text x="4" y="${i * rowH + 13}" font-size="11" fill="${SVG_COLORS.label}">${label}</text><rect x="${x}" y="${i * rowH + 4}" width="${wpx}" height="10" rx="3" fill="${fill}"/>`
              })
              .join('')
            const svgH = Math.min(10, cards.length) * rowH + 4
            // No width or height on the element: it takes the markup's own width up to the pane's and
            // scales down to fit a narrow one, rather than running past it at 520 pixels.
            return (
              <Svg
                source={`<svg xmlns="http://www.w3.org/2000/svg" width="${pxW}" height="${svgH}" viewBox="0 0 ${pxW} ${svgH}">${rects}</svg>`}
                alt={`${cards.length} agenti su un asse temporale`}
              />
            )
          })()
        : null

    // Inline above the prompt (the terminal's main screen), the pane is a summary of at most 8 rows.
    const isMini = layout === 'mini' || (layout === 'auto' && e.props.placement === 'inline')
    if (isMini) {
      const live = [...cards.filter(c => c.status === 'running'), ...cards.filter(c => c.status !== 'running').reverse()].slice(0, 3)
      const counts = `${s.rule} consentiti · ${s.cleared} ${decider}${s.ask > 0 ? ` · ${s.ask} in attesa` : ''} · ${s.deny} negati`
      const strip = g.recent.slice(-Math.max(4, marksIn(W - cfg.gateLabel.length - 2 - counts.length, isTerminal)))
      const mg = ctxFill.pct !== null ? gauge(ctxFill.pct, 6) : null
      return (
        <Box flexDirection="column" width={W}>
          {line(
            [
              {
                spans: [
                  { text: modelName, color: C.main, bold: true },
                  { text: m.isRunning ? ' ● al lavoro' : ' ○ inattivo', color: m.isRunning ? C.main : C.dim },
                ],
              },
              mg
                ? {
                    spans: [
                      { text: '· ', dim: true },
                      { text: `${CTX_ICON} `, color: pctColor(ctxFill.pct ?? 0, C) },
                      { text: mg.on, color: pctColor(ctxFill.pct ?? 0, C) },
                      { text: mg.off, color: C.faint },
                      { text: ` ${Math.round(ctxFill.pct ?? 0)}%` },
                      ...(u.compactions > 0 ? [{ text: ` ${compactMark(u)}`, color: C.amber }] : []),
                    ],
                  }
                : u.compactions > 0
                  ? { spans: [{ text: compactMark(u), color: C.amber }] }
                  : null,
              u.costUsd !== null ? { spans: [{ text: `· ${fmtUsd(u.costUsd)}`, dim: true }] } : null,
              showArchitect ? { spans: [{ text: `· ${cfg.architectLabel.toLowerCase()} ${advising ? 'in consulto' : a.consults.length}`, color: C.arch }] } : null,
            ],
            W,
          )}
          {strip.length > 0 ? (
            <Box columnGap={1}>
              <Text dimColor>{cfg.gateLabel.toLowerCase()}</Text>
              {markRow(strip.map(checkMark))}
              <Text color={s.deny > 0 ? C.warn : s.ask > 0 ? C.amber : C.dim} wrap="truncate">
                {counts}
              </Text>
            </Box>
          ) : null}
          {live.map(c => (
            <Box columnGap={1}>
              <Text color={statusColor(c)}>{glyph(c)}</Text>
              <Box width={Math.max(6, W - 30)} flexShrink={0}>
                <Text wrap="truncate">{cardTitle(c)}</Text>
              </Box>
              {c.steps > 0 ? <Text dimColor>{`ctx ${kTokens(c.ctx)}`}</Text> : null}
              {clock(`mini-clock-${c.id}`, c.spawnedAt, c.endedAt, C.dim)}
            </Box>
          ))}
          {cards.length > live.length ? (
            <Text color={C.faint} wrap="truncate">{`+${cards.length - live.length} altri agenti · /almods layout compact per vederli tutti`}</Text>
          ) : null}
          {lp.length > 0 ? <Text dimColor wrap="truncate">{`altri cicli ${lp.length} · ${lp.filter(l => isLoopActive(l, now)).length} attivi`}</Text> : null}
          {!m.isRunning && r ? (
            <Text dimColor wrap="truncate">
              {`ultimo turno ${fmtDuration(r.durationMs)} · ${plural(r.agents, 'agente', 'agenti')} · ${plural(r.edits, 'modifica', 'modifiche')} · ${plural(r.errors, 'errore', 'errori')}${r.costDelta !== null ? ` · +${fmtUsd(r.costDelta)}` : ''}`}
            </Text>
          ) : null}
        </Box>
      )
    }

    const body = isWide ? (
      <Box flexDirection="column">
        <Box columnGap={2} alignItems="flex-start">
          {fr.left}
          {fr.right}
        </Box>
        {fr.log}
      </Box>
    ) : (
      fr.left
    )

    const hasVer = !!verText && W >= 30
    const headRightW = hasVer ? cellWidth(verText) : 0
    return (
      <Box flexDirection="column" width={W}>
        {/* Below 40 columns the frame's own title names the pane, so the header starts at the model.
            The mod's version stands at the right, where the room allows it. */}
        <Box key="head" width={W} justifyContent="space-between">
        {line(
          [
            // The name in small capitals after a coloured bar: AL in one colour, MODS in another.
            {
              spans: [
                { text: '▌', color: C.main },
                { text: 'ᴀʟ', color: C.main, bold: true },
                { text: 'ᴍᴏᴅꜱ', color: C.agent, bold: true },
              ],
            },
            showArchitect
              ? {
                  spans: [
                    { text: '· ', color: C.dim, bold: true },
                    { text: cfg.architectLabel, color: C.arch, bold: true },
                    { text: advising ? ' IN CONSULTO' : ' REPERIBILE', bold: true },
                  ],
                }
              : null,
          ],
          W - headRightW - 1,
          1,
        )}
        <Box key="head-right" flexShrink={0} columnGap={2}>
          {hasVer ? (
            <Text key="head-ver" color={C.text} bold>
              {verText}
            </Text>
          ) : null}
        </Box>
        </Box>
        {/* One row under the name: the path before the root faint, shortened in the middle when it doesn't
            fit; the root's name bold in the main colour; then, when the session runs in another folder, `…` for
            the folders between and the current one's name bold in the agents' colour. */}
        {hasPath || dimsText
          ? (() => {
              const dimsW = dimsText ? cellWidth(dimsText) + 2 : 0
              const pp = projectPath(rootPath, curPath, W - 1 - dimsW)
              return (
                <Box key="head-path" width={W} justifyContent="space-between">
                  {!hasPath ? <Box /> : line(
                    [
                      {
                        spans: [
                          { text: '▌', color: C.main },
                          ...(pp.head ? [{ text: pp.head, color: C.dim }] : []),
                          { text: pp.root, color: C.main, bold: true },
                          ...(pp.cur ? [{ text: pp.mid, color: C.dim }, { text: pp.cur, color: C.agent, bold: true }] : []),
                        ],
                      },
                    ],
                    W - dimsW,
                  )}
                  {dimsText ? (
                    // A cell of room on the right, as the version's, keeps it off the frame.
                    <Box key="head-dims" flexShrink={0} paddingRight={1}>
                      <Text color={C.dim}>{dimsText}</Text>
                    </Box>
                  ) : null}
                </Box>
              )
            })()
          : null}
        {headGap > 0 ? <Box key="head-gap" height={headGap} /> : null}
        {body}
        {svgLanes}
      </Box>
    )
  }).catch(($, e, next) => {
    // Without this a failed draw leaves the engine's empty pane.
    const { Box, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="column" width={Math.max(20, e.props.bodyColumns)}>
        <Text bold>ALMODS</Text>
        <Text color={C.warn} wrap="wrap">{`disegno fallito (${next.error.kind}): ${next.error.message ?? 'nessun messaggio'}`}</Text>
      </Box>
    )
  })
}
