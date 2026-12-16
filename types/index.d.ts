export type Moment = 'before a plan' | 'error repeats' | 'before done'

export type Bucket = 'file' | 'shell' | 'other'

/** rule: settings allowed it. ask: put to the decider, outcome pending. cleared: asked, then ran. deny: refused. */
export type Verdict = 'rule' | 'ask' | 'cleared' | 'deny'

export type Main = {
  model: string
  effort: string
  mode: string
  steps: number
  isRunning: boolean
  /** The main loop's last answered request: time to its first piece of response. Null until one is
   *  measured, absent in older state; a `tokPerS` kept by 0.5.0 and earlier is ignored. */
  speed?: { ttftMs: number } | null
}

export type Usage = {
  pct: number | null
  tokens: number | null
  window: number
  /** The compaction window (`autoCompactWindow`, or the host's own) the host measures context against, when auto-compaction
   *  is on and the window is smaller than the model's; null when none is set or none could be read. */
  compactWindow: number | null
  /** The model window `compactWindow` was read for, so a model switch reads it again; 0 = not read yet. */
  compactFor: number
  /** Reads for this model window that came back with no breakdown or failed; it stops asking at 3. */
  compactMisses: number
  costUsd: number | null
  /** `resetsAt`: when the window resets, in ms since the epoch; null when the API gave no time,
   *  absent in state saved before it was kept. */
  limits: { kind: string; pct: number; resetsAt?: number | null }[]
  compactions: number
  lastCompactAt: number | null
  /** `compactions` counts main-loop requests that found the context emptied (afterFillRead), not
   *  session.compact calls, which Claude Code's built-in guard keeps from user plugins. */
  isCompactEstimate: boolean
  /** session.compact has reached ALMods: from then on the count is that hook's alone. */
  isCompactHooked: boolean
  /** A main-loop response has come back since the context last started over (a new session, a /clear,
   *  a compaction), so `$.session.usage()` reports a fill until the next compaction. */
  hasFill: boolean
  /** The last main-loop response: the prompt cache lives `ttl` from it. Null before one; absent in older state. */
  lastResponseAt?: number | null
  /** The prompt cache's lifetime, resolved as Claude Code does; absent in older state. */
  ttl?: '5m' | '1h'
}

export type Consult = { id: string; at: number; endAt: number | null; moment: Moment; via: string }

export type Architect = { consults: Consult[]; ids: string[]; seen: string[]; lastAdvice: string }

export type Check = {
  id: string
  tool: string
  bucket: Bucket
  verdict: Verdict
  inSubagent: boolean
  detail: string
  at: number
}

export type Tally = { rule: number; ask: number; cleared: number; deny: number }

export type Gate = { recent: Check[]; totals: Record<Bucket, Tally> }

export type ToolNote = { tool: string; text: string; isError: boolean }

export type AgentCard = {
  id: string
  type: string
  model: string
  description: string
  status: string
  spawnedAt: number
  endedAt: number | null
  /** The agent's context now: input + cache read + cache write of its latest step. */
  ctx: number
  /** Tokens sent, summed over its steps: each step's input + cache read + cache write. */
  sent: number
  /** Output tokens summed over its steps. */
  out: number
  steps: number
  lastStop: string | null
  tools: ToolNote[]
  answer: string
}

/** A model loop whose id matches no card: a workflow agent, a compaction or a memory fork. */
export type Loop = { id: string; steps: number; firstAt: number; lastAt: number; isDone: boolean }

export type LogLine = {
  at: number
  who: string
  text: string
  agentId: string | null
  kind: 'info' | 'error' | 'consult' | 'done'
}

export type Turn = {
  edits: number
  errorStreak: number
  errors: number
  isReviewing: boolean
  startedAt: number
  costAtStart: number | null
}

export type Receipt = {
  durationMs: number
  agents: number
  edits: number
  errors: number
  costDelta: number | null
  reason: string
}

export type Layout = 'auto' | 'compact' | 'wide' | 'mini'

export type View = { expanded: string | null; gateOpen: Bucket | null; layout: Layout | null; page?: Page; planOpen?: string | null; exploreOpen?: string[]; exploreSel?: number; exploreTop?: number; exploreConfirm?: string | null; hideSessions?: boolean; hideLog?: boolean; hideAgents?: boolean; hideTasks?: boolean; agentsTop?: number | null; tasksTop?: number; sessionsTop?: number; logTop?: number; gateShown?: Bucket[]; gateTop?: Partial<Record<Bucket, number>> }

/** What the pane shows: the dashboard, or the sounds setup page. */
/** `suoni` is the setup page's former name, kept so a stored view still opens it. */
export type Page = 'dash' | 'setup' | 'suoni' | 'piani' | 'esplora'

/** A file the agent created or changed in this session: its full path and when. */
export type TouchedFile = { path: string; at: number; isNew: boolean }

/** One step of a plan: its text and how far it got. */
export type PlanItem = { text: string; status: 'done' | 'doing' | 'todo' }

/** A development plan of this project: an agent's task list, or a plan-mode file. */
export type PlanInfo = {
  id: string
  kind: 'attivita' | 'piano'
  title: string
  summary: string
  items: PlanItem[]
  mtimeMs: number
}

/** One sound cue: whether it plays, and which file of the system's sounds folder. */
export type SoundCue = { on: boolean; file: string }

/** The sound settings, kept between sessions: at the end of a task, and when an answer is needed. */
export type SoundPrefs = { fine: SoundCue; risposta: SoundCue }

/** An artifact published in this session: its claude.ai link, its title, when. */
export type Preview = { url: string; title: string; at: number }

export type Roster = { architectTypes: string[] }

/** A saved session of this project another may resume: its id, a title, and when it last changed. */
export type SavedSession = { id: string; title: string; mtimeMs: number }

declare module 'claude-code' {
  interface PluginState {
    'almods': {
      meta: { schemaVersion: number }
      main: Main
      usage: Usage
      architect: Architect
      gate: Gate
      agents: AgentCard[]
      loops: Loop[]
      log: LogLine[]
      turn: Turn
      receipt: Receipt | null
      view: View
      roster: Roster
      sessions: SavedSession[]
      sounds: SoundPrefs
      soundFiles: string[]
      previews: Preview[]
      previewAuto: boolean
      plans: PlanInfo[]
      touched: TouchedFile[]
      updates: { minutes: number; status: string }
      bgTasks: BgTask[]
      ctxLimit: { on: boolean; pct: number }
    }
  }
}

/** A background task of the main conversation: a shell moved to the background, a monitor, a workflow. */
export type BgTask = {
  id: string
  kind: 'shell' | 'monitor' | 'workflow'
  /** What it does: the call's description, else its command or workflow name. */
  label: string
  startedAt: number
  /** When its end was heard (a notification, a stop); null while running. */
  endedAt: number | null
  /** `running`, else how it ended: `completed`, `failed`, `killed` or the notification's own word. */
  status: string
}
