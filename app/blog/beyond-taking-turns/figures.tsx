'use client'

import { ArrowUp, Music, Plus, RotateCcw } from 'lucide-react'
import { motion, useInView, useReducedMotion } from 'motion/react'
import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { Figure } from '../figure'

// The figures of "Why Are We Still Taking Turns with AI?", drawn in the visual
// language of the two demos it is about (demos.liubruce.me/intra-turn): blue for
// you and green for the AI (app/globals.css), strips that show who holds the
// floor over time, and the demos' own underlines, blanks and cards. The two
// replays use what the demos' recorded examples said (their web/public/replays),
// cut down to what a figure needs. The three systems of the thesis are redrawn
// from the talk "Beyond Taking Turns in Human-AI Interaction": its examples,
// and for Doki the document of its recorded demo.

const IMG = '/img/blog/beyond-taking-turns'

type Who = 'you' | 'ai'

const YOU_BG = 'bg-[var(--turn-you)]'
const AI_BG = 'bg-[var(--turn-ai)]'

/** The card a figure's example sits in */
const STAGE = 'border-border bg-muted/40 rounded-[var(--radius-xl)] border'

/** The dot of who is speaking */
function Dot({ who, className = '' }: { who: Who; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-2 shrink-0 rounded-full ${who === 'you' ? YOU_BG : AI_BG} ${className}`}
    />
  )
}

/** The send button, as it is in a chat's message box */
function Send({ className = 'size-5' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full text-white ${YOU_BG} ${className}`}
    >
      <ArrowUp className="size-[60%]" strokeWidth={2.75} />
    </span>
  )
}

/** True once `on` has held for `ms`; false again as soon as it doesn't */
function useSettled(on: boolean, ms: number) {
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    if (!on) {
      setSettled(false)
      return
    }
    const timer = setTimeout(() => setSettled(true), ms)
    return () => clearTimeout(timer)
  }, [on, ms])
  return settled
}

// -----------------------------------------------------------------------------
// Figure 1: ELIZA, and a chat today
// -----------------------------------------------------------------------------

type Line = readonly [who: Who, text: string]

// The opening of the conversation in Weizenbaum's 1966 paper, where ELIZA's
// replies are printed in capitals
const ELIZA: Line[] = [
  ['you', 'Men are all alike.'],
  ['ai', 'IN WHAT WAY'],
  ['you', 'They’re always bugging us about something or other.'],
  ['ai', 'CAN YOU THINK OF A SPECIFIC EXAMPLE'],
  ['you', 'Well, my boyfriend made me come here.'],
  ['ai', 'YOUR BOYFRIEND MADE YOU COME HERE'],
]

const TODAY: Line[] = [
  ['you', 'Help me plan a birthday party.'],
  ['ai', 'Sure! Here are a few ideas…'],
  ['you', 'Can you make it shorter?'],
  ['ai', 'Of course. Here’s a shorter list…'],
  ['you', 'Add a budget for each one.'],
  ['ai', 'Done. Here’s the updated plan…'],
]

function Transcript({ lines }: { lines: Line[] }) {
  return (
    <ul className="space-y-2.5">
      {lines.map(([who, text]) => (
        <li key={text} className="flex gap-2.5">
          <Dot who={who} className="mt-[0.42em]" />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  )
}

/** What a panel shows, over it: its name, and a few words on it */
function Title({ children, note }: { children: ReactNode; note: string }) {
  return (
    <p className="mb-2.5 flex items-baseline gap-2 text-[14px] font-medium">
      <span className="text-foreground tabular-nums">{children}</span>
      <span className="text-muted-foreground text-[13px] font-normal">
        {note}
      </span>
    </p>
  )
}

function Era({
  year,
  name,
  crt,
  children,
}: {
  year: string
  name: string
  /** Shown on a terminal of its time: green phosphor on a dark tube */
  crt?: boolean
  children: ReactNode
}) {
  return (
    <div className="flex flex-col">
      <Title note={name}>{year}</Title>
      <div
        className={`flex flex-1 flex-col px-4 py-3.5 leading-snug ${
          crt
            ? 'turn-crt rounded-[var(--radius-xl)]'
            : `text-foreground/90 ${STAGE}`
        }`}
      >
        {children}
      </div>
    </div>
  )
}

export function ElizaFigure() {
  return (
    <Figure
      number={1}
      fixed={false}
      caption={
        <>
          ELIZA in 1966, with the opening of the conversation in
          Weizenbaum&rsquo;s paper, and a chat with an AI product today. The
          dots show who is speaking: a person, then the machine, in the same
          order sixty years apart.
        </>
      }
    >
      <div className="grid gap-6 sm:grid-cols-2 sm:gap-4">
        <Era year="1966" name="ELIZA" crt>
          <div className="font-mono text-[12.5px] tracking-[0.02em]">
            <Transcript lines={ELIZA} />
          </div>
          {/* The person's next turn, about to be typed */}
          <p className="mt-auto flex h-9 items-center gap-2.5 pt-4">
            <Dot who="you" />
            <span
              aria-hidden="true"
              className="turn-caret h-[15px] w-[8px] bg-current shadow-[0_0_8px_currentColor]"
            />
          </p>
        </Era>
        <Era year="2026" name="Every AI product">
          <div className="text-[13px]">
            <Transcript lines={TODAY} />
          </div>
          <div className="mt-auto pt-4">
            <p className="border-border bg-secondary text-muted-foreground flex h-9 items-center justify-between rounded-full border pr-1.5 pl-3.5 text-[13px]">
              Ask anything
              <Send className="size-6" />
            </p>
          </div>
        </Era>
      </div>
    </Figure>
  )
}

// -----------------------------------------------------------------------------
// Who holds the floor, over time: the strips of figures 2 and 8
// -----------------------------------------------------------------------------

/** A stretch of one side's activity, placed in percent of the strip's clock */
type Span = {
  at: number
  len: number
  /** What it is, written inside it (figure 8) */
  say?: string
  /** You press send at its end: the end of a turn */
  send?: boolean
  /** A band of thinking that nobody sees, rather than something said */
  soft?: boolean
}

function Segment({ who, span }: { who: Who; span: Span }) {
  const place = { left: `${span.at}%`, width: `${span.len}%` }
  if (span.soft) {
    return (
      <span
        className="absolute inset-y-0 rounded-[5px] border border-dashed border-[var(--turn-ai)]/55 bg-[var(--turn-ai)]/12"
        style={place}
      />
    )
  }
  if (!span.say) {
    return (
      <span
        className={`absolute inset-y-0 rounded-[5px] opacity-85 ${who === 'you' ? YOU_BG : AI_BG}`}
        style={place}
      />
    )
  }
  return (
    <span
      className={`absolute inset-y-0 flex items-center gap-1 rounded-full pl-2.5 text-[12.5px] font-medium whitespace-nowrap ${
        span.send ? 'pr-1' : 'pr-2.5'
      } ${
        who === 'you'
          ? 'bg-[var(--turn-you)]/12 text-[var(--turn-you-ink)]'
          : 'bg-[var(--turn-ai)]/14 text-[var(--turn-ai-ink)]'
      }`}
      style={place}
    >
      <span className="min-w-0 flex-1 truncate">{span.say}</span>
      {span.send && <Send />}
    </span>
  )
}

/**
 * Two lanes on one clock, you above and the AI below, in a faint track. A tick
 * is a glance or a click: something cheaper than a turn.
 */
function Strip({
  label,
  you,
  ai,
  youTicks = [],
  aiTicks = [],
  lane,
}: {
  /** What the strip shows, for a screen reader */
  label: string
  you: Span[]
  ai: Span[]
  youTicks?: number[]
  aiTicks?: number[]
  /** A lane's height, in px */
  lane: number
}) {
  const lanes = [
    { who: 'you' as const, spans: you, ticks: youTicks },
    { who: 'ai' as const, spans: ai, ticks: aiTicks },
  ]
  return (
    <div
      role="img"
      aria-label={label}
      className="bg-foreground/[0.045] rounded-[12px] p-1"
    >
      <div className="flex flex-col gap-1">
        {lanes.map(({ who, spans, ticks }) => (
          <div key={who} className="relative" style={{ height: lane }}>
            {spans.map((span) => (
              <Segment key={`${span.at}-${span.len}`} who={who} span={span} />
            ))}
            {ticks.map((at) => (
              <span
                key={at}
                className={`absolute top-1/2 h-3.5 w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full ${who === 'you' ? YOU_BG : AI_BG}`}
                style={{ left: `${at}%` }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function LegendDot({ who, children }: { who: Who; children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <Dot who={who} />
      {children}
    </span>
  )
}

/** One way of sharing the floor: what it is called, and its strip */
type Way = {
  name: string
  /** The system it comes from, after its name */
  from?: string
  does: string
  /** What its strip shows, for a screen reader */
  reads: string
  you: Span[]
  ai: Span[]
  youTicks?: number[]
  aiTicks?: number[]
}

/**
 * Ways of sharing the floor, one to a row on the same clock. The first is how
 * chat works today, set apart from the others by a line. The legend's own
 * entries (children) follow "you" and "AI".
 */
function Ways({
  ways,
  label,
  lane,
  children,
}: {
  ways: Way[]
  /** The width of the names' column, in px */
  label: number
  /** A lane's height, in px */
  lane: number
  children: ReactNode
}) {
  return (
    <div className={`px-6 pt-6 pb-5 ${STAGE}`}>
      <div className="flex flex-col gap-5">
        {ways.map((way, i) => (
          <div
            key={way.name}
            className={`grid items-center gap-x-5 ${
              i === 1 ? 'border-foreground/[0.08] border-t pt-5' : ''
            }`}
            style={{ gridTemplateColumns: `${label}px 1fr` }}
          >
            <div className="min-w-0">
              <p className="flex items-baseline gap-2 text-[14px] leading-5 font-medium">
                <span
                  className={
                    i === 0 ? 'text-muted-foreground' : 'text-foreground'
                  }
                >
                  {way.name}
                </span>
                {way.from && (
                  <span className="text-muted-foreground text-[12px] font-normal whitespace-nowrap">
                    {way.from}
                  </span>
                )}
              </p>
              <p className="text-muted-foreground truncate text-[12.5px] leading-5">
                {way.does}
              </p>
            </div>
            <Strip
              label={`${way.name}: ${way.reads}.`}
              you={way.you}
              ai={way.ai}
              youTicks={way.youTicks}
              aiTicks={way.aiTicks}
              lane={lane}
            />
          </div>
        ))}
      </div>
      <div
        className="text-muted-foreground mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[12px]"
        style={{ paddingLeft: label + 20 }}
      >
        <LegendDot who="you">you</LegendDot>
        <LegendDot who="ai">AI</LegendDot>
        {children}
      </div>
    </div>
  )
}

// -----------------------------------------------------------------------------
// Figure 2: turn-taking, and three structures beyond it
// -----------------------------------------------------------------------------

/** Many short contributions, packed one after another from the left */
const packed = (lengths: number[], gap: number): Span[] => {
  let at = 0
  return lengths.map((len) => {
    const span = { at, len }
    at += len + gap
    return span
  })
}

// After Figure 1.2 of the thesis
const STRUCTURES: Way[] = [
  {
    name: 'Turn-taking',
    does: 'One side at a time',
    reads: 'you and the AI take turns, one side at a time',
    you: [
      { at: 0, len: 22 },
      { at: 49, len: 22 },
    ],
    ai: [
      { at: 24.5, len: 22 },
      { at: 73.5, len: 22 },
    ],
  },
  {
    name: 'Parallel',
    from: 'Visual Captions',
    does: 'Both active at once',
    reads: 'the AI contributes while you are still speaking',
    you: [
      { at: 0, len: 40 },
      { at: 52, len: 40 },
    ],
    ai: [
      { at: 7, len: 8 },
      { at: 24, len: 8 },
      { at: 59, len: 8 },
      { at: 76, len: 8 },
    ],
  },
  {
    name: 'Proactive',
    from: 'Inner Thoughts',
    does: 'Thinks all along, speaks up',
    reads:
      'the AI keeps thinking in the background, and speaks when it has something to say',
    you: [
      { at: 0, len: 22 },
      { at: 49, len: 22 },
    ],
    ai: [
      { at: 0, len: 95.5, soft: true },
      { at: 24.5, len: 22 },
      { at: 73.5, len: 22 },
    ],
  },
  {
    name: 'Persistent',
    from: 'Doki',
    does: 'Small edits to one document',
    reads: 'you and the AI make many small contributions to one shared space',
    you: packed([4, 6, 3, 3, 9, 6, 6, 4, 4, 7, 6, 4, 5, 6], 1.7),
    ai: packed([3, 10, 4, 3, 4, 11, 7, 4, 8, 3, 7, 5, 4, 3], 1.7),
  },
]

export function StructuresFigure() {
  return (
    <Figure
      number={2}
      caption={
        <>
          Who is active over time, in turn-taking and in the three structures
          from my thesis that go beyond it (after its Figure 1.2). Each comes
          from one of the systems below.
        </>
      }
    >
      <Ways ways={STRUCTURES} label={196} lane={22}>
        <span className="flex items-center gap-1.5">
          <i className="h-2.5 w-5 rounded-[4px] border border-dashed border-[var(--turn-ai)]/55 bg-[var(--turn-ai)]/12" />
          thinking, unseen
        </span>
      </Ways>
    </Figure>
  )
}

// -----------------------------------------------------------------------------
// Figure 3: Visual Captions, two channels at the same time
// -----------------------------------------------------------------------------

// What is said, the words the AI picks up, and where its picture comes from.
// Sukiyaki and Disneyland are the paper's and the talk's own examples; the
// photos stand in for what the system showed (free to use, as in the talk).
const HEARD = [
  {
    before: 'I don’t know what ',
    word: 'sukiyaki',
    after: ' is.',
    image: 'sukiyaki',
    shows: 'A pot of sukiyaki',
    source: 'from the web',
  },
  {
    before: 'We had an amazing time at ',
    word: 'Disneyland',
    after: '.',
    image: 'castle',
    shows: 'The castle at Disneyland',
    source: 'from my own album',
  },
  {
    before: 'You can see ',
    word: 'Mount Fuji',
    after: ' from the train.',
    image: 'fuji',
    shows: 'Mount Fuji behind a pagoda',
    source: 'from the web',
  },
]

/** A voice that doesn't stop: the heights of its bars, in percent, the same on every render */
const VOICE = Array.from(
  { length: 90 },
  (_, i) => 24 + ((i * 53 + (i % 7) * 29 + (i % 4) * 17) % 68),
)

/** A channel's name, at the head of its lane */
function Channel({
  who,
  name,
  does,
}: {
  who: Who
  name: string
  does: string
}) {
  return (
    <p className="flex items-center gap-2 text-[13px] leading-tight">
      <Dot who={who} />
      <span>
        <span className="text-foreground font-medium">{name}</span>
        <span className="text-muted-foreground block">{does}</span>
      </span>
    </p>
  )
}

export function CaptionsFigure() {
  return (
    <Figure
      number={3}
      caption={
        <>
          Visual Captions, redrawn. The speech never stops, and the AI never
          takes a turn: its pictures arrive on a second channel, next to the
          words they are about. The photos here stand in for what the system
          showed.
        </>
      }
    >
      <div className={`px-6 pt-6 pb-6 ${STAGE}`}>
        <div className="grid grid-cols-[76px_1fr] items-center gap-x-5">
          <Channel who="you" name="People" does="talking" />
          <div
            aria-hidden="true"
            className="bg-foreground/[0.045] flex h-11 items-center gap-[2px] rounded-[12px] px-3"
          >
            {VOICE.map((height, i) => (
              <span
                key={i}
                className={`flex-1 rounded-full opacity-75 ${YOU_BG}`}
                style={{ height: `${height}%` }}
              />
            ))}
          </div>

          {/* What was just said, under the voice */}
          <div className="col-start-2 mt-2.5 mb-3.5 grid grid-cols-3 gap-x-5 px-3">
            {HEARD.map((line) => (
              <p
                key={line.word}
                className="text-foreground/85 text-[13px] leading-snug"
              >
                &ldquo;{line.before}
                <span className="font-medium text-[var(--turn-you-ink)]">
                  {line.word}
                </span>
                {line.after}&rdquo;
              </p>
            ))}
          </div>

          <Channel who="ai" name="AI" does="showing" />
          <div className="bg-foreground/[0.045] grid grid-cols-3 gap-x-5 rounded-[12px] px-3 py-2.5">
            {HEARD.map((line) => (
              <p key={line.word} className="flex items-center gap-2.5">
                <img
                  src={`${IMG}/${line.image}.jpg`}
                  alt={line.shows}
                  className="size-[68px] shrink-0 rounded-[10px] object-cover shadow-[0_0_0_2px_var(--turn-ai)]"
                />
                <span className="text-muted-foreground text-[12px] leading-snug">
                  {line.source}
                </span>
              </p>
            ))}
          </div>
        </div>
      </div>
    </Figure>
  )
}

// -----------------------------------------------------------------------------
// Figure 4: Inner Thoughts, thinking that doesn't wait for a turn
// -----------------------------------------------------------------------------

// After the talk's slide "Looking at it from today": the same offsite, asked of
// a reasoning model in a chat, and talked over in a group chat that an Inner
// Thoughts agent is in. An illustration, not a recorded run.

/** A chat with a reasoning model: it thinks once a message is sent, then answers */
const REASONING = [
  {
    ask: 'Should we do the offsite the week of March 9?',
    thought: 'Thought for 14 seconds',
    answer: 'That week works for most of the team…',
  },
  {
    ask: 'Great, let’s lock it in.',
    thought: 'Thought for 6 seconds',
    answer: 'Done. I’ve sent the invites.',
  },
]

/** The group chat the agent is in */
const OFFSITE: { who: Who; name: string; says: string }[] = [
  {
    who: 'you',
    name: 'Maya',
    says: 'Should we do the offsite the week of March 9?',
  },
  {
    who: 'you',
    name: 'Dev',
    says: 'Works for me. I can book the venue today.',
  },
  { who: 'ai', name: 'AI', says: 'Half of the team is away that week.' },
  { who: 'you', name: 'Maya', says: 'Oh, good catch.' },
]

/** What the agent thinks meanwhile, as it comes; one of them is said */
const THOUGHTS: { text: string; said?: boolean }[] = [
  { text: 'Who is traveling in March?' },
  { text: 'The venue needs two weeks’ notice' },
  { text: 'Half of the team is away that week', said: true },
  { text: 'No budget mentioned yet' },
  { text: 'Dev booked this venue before' },
  { text: 'Maybe suggest the week after' },
]

/** Thinking that nobody sees: dashed, as in figure 2 */
const UNSEEN = 'border border-dashed border-[var(--turn-ai)]/55'
/** What the agent says out loud */
const SAID =
  'text-foreground border border-[var(--turn-ai)] bg-[var(--turn-ai)]/18'

export function ThoughtsFigure() {
  return (
    <Figure
      number={4}
      fixed={false}
      caption={
        <>
          Thinking inside a turn, and thinking that doesn&rsquo;t wait for one.
          A reasoning model thinks after you send and before it replies. With
          Inner Thoughts, the agent&rsquo;s thoughts keep coming while people
          talk. Most stay unsaid, and one is said without anyone asking. An
          illustration, after a slide from my talk.
        </>
      }
    >
      <div className="grid gap-6 sm:grid-cols-[5fr_7fr] sm:gap-4">
        {/* Thinking that starts with your message and ends with the reply */}
        <div className="flex flex-col">
          <Title note="thinking happens inside a turn">Reasoning models</Title>
          <div
            className={`flex flex-1 flex-col gap-2.5 px-4 py-4 text-[13px] leading-snug ${STAGE}`}
          >
            {REASONING.map((turn) => (
              <Fragment key={turn.ask}>
                <p className="bg-foreground/[0.06] text-foreground/90 ml-auto max-w-[88%] rounded-[14px] px-3 py-1.5">
                  {turn.ask}
                </p>
                <div className="flex flex-col items-start gap-1.5">
                  <span
                    className={`rounded-full bg-[var(--turn-ai)]/[0.07] px-2.5 py-0.5 text-[12px] font-medium text-[var(--turn-ai-ink)] ${UNSEEN}`}
                  >
                    {turn.thought}
                  </span>
                  <p className="text-foreground/90 flex gap-2">
                    <Dot who="ai" className="mt-[0.42em]" />
                    {turn.answer}
                  </p>
                </div>
              </Fragment>
            ))}
          </div>
        </div>

        {/* The talk, and beside it the thoughts, which never stop */}
        <div className="flex flex-col">
          <Title note="thinking doesn’t wait for a turn">Inner Thoughts</Title>
          <div className={`relative flex-1 overflow-hidden ${STAGE}`}>
            <ul className="flex flex-col items-start gap-2.5 py-4 pr-[calc(42%+14px)] pl-4 text-[13px] leading-snug">
              {OFFSITE.map((line) => (
                <li
                  key={line.says}
                  className={`rounded-[14px] px-3 py-1.5 ${
                    line.who === 'ai'
                      ? SAID
                      : 'bg-foreground/[0.06] text-foreground/90'
                  }`}
                >
                  <span
                    className={`mr-1.5 text-[12px] font-medium ${
                      line.who === 'ai'
                        ? 'text-[var(--turn-ai-ink)]'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {line.name}
                  </span>
                  {line.says}
                </li>
              ))}
            </ul>

            <div className="turn-stream absolute inset-y-0 right-0 w-[42%] overflow-hidden border-l border-dashed border-[var(--turn-ai)]/45 bg-[var(--turn-ai)]/[0.05] px-3">
              {/* Written twice, so that it can move up by one copy and start over */}
              <ul className="turn-flow text-[12px] leading-snug">
                {[false, true].map((again) =>
                  THOUGHTS.map((thought) => (
                    <li
                      key={`${again}-${thought.text}`}
                      aria-hidden={again}
                      className={`mb-2 rounded-[10px] px-2.5 py-1.5 ${
                        thought.said
                          ? SAID
                          : `bg-secondary text-foreground/75 ${UNSEEN}`
                      }`}
                    >
                      {thought.text}
                      {thought.said && <span className="sr-only"> (said)</span>}
                    </li>
                  )),
                )}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </Figure>
  )
}

// -----------------------------------------------------------------------------
// Figure 5: Doki, one document that both write in
// -----------------------------------------------------------------------------

// The document of the talk's recorded demo, "A Sprout on Mars", after its agent
// was asked for a faster cut with music: what I had typed, and what the agent
// wrote into it. Doki's own colors for tags and definitions (app/globals.css).

/** A name defined in the document, as Doki's editor colors it */
export function Tag({ children }: { children: string }) {
  return <span className="font-medium text-[var(--doki-sky)]">{children}</span>
}

/** A definition's type, as the chip Doki puts before it, and its "=" */
function Defines({
  emoji,
  type,
  tag,
}: {
  emoji: string
  type: string
  tag: string
}) {
  return (
    <>
      <span className="mr-1.5 inline-flex items-center gap-1 rounded-md border border-[var(--doki-sky-line)] bg-[var(--doki-sky-bg)] px-1.5 py-px align-[0.06em] text-[0.82em] font-medium whitespace-nowrap text-[var(--doki-sky)]">
        <span aria-hidden="true">{emoji}</span>
        {type}
      </span>
      <Tag>{tag}</Tag>
      <span className="mx-1 font-medium text-[var(--doki-rose)]">=</span>
    </>
  )
}

/** A picture Doki made, in the line it was made from */
function Made({
  image,
  shows,
  wide,
}: {
  image: string
  shows: string
  wide?: boolean
}) {
  return (
    <img
      src={`${IMG}/${image}.jpg`}
      alt={shows}
      className={`border-border mr-1.5 inline-block h-[24px] rounded-[5px] border object-cover align-[-6px] ${
        wide ? 'w-[43px]' : 'w-[24px]'
      }`}
    />
  )
}

/** How long a cut runs */
function Runs({ seconds }: { seconds: number }) {
  return (
    <span className="bg-secondary border-border mx-0.5 rounded border px-1 font-mono text-[11px] whitespace-nowrap">
      {seconds}s
    </span>
  )
}

/** Words the agent wrote into the document */
function Agent({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-[3px] bg-[var(--turn-ai)]/18 box-decoration-clone px-0.5 py-px">
      {children}
    </span>
  )
}

/** A line of the document, and who wrote in it */
function DocLine({ by, children }: { by: Who[]; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[34px_1fr] gap-x-2">
      <span className="text-muted-foreground flex flex-col gap-1.5 pt-[7px] text-[11px] leading-none">
        {by.map((who) => (
          <span key={who} className="flex items-center gap-1.5">
            <Dot who={who} />
            {who === 'you' ? 'me' : 'AI'}
          </span>
        ))}
      </span>
      <p>{children}</p>
    </div>
  )
}

export function DokiFigure() {
  return (
    <Figure
      number={5}
      fixed={false}
      caption={
        <>
          A Doki document, shortened, after I asked its agent for a faster cut
          with music. The agent defined a new object, wrote a line of music, and
          cut my one shot into three, all in the text I was already working in.
          Green marks what it wrote; the colors are added for this figure.
        </>
      }
    >
      <div className={`overflow-hidden ${STAGE}`}>
        <p className="border-border flex items-center gap-2 border-b px-4 py-2.5 text-[13px] sm:px-5">
          <span className="text-foreground font-medium">Doki</span>
          <span className="text-muted-foreground/60">/</span>
          <span className="text-muted-foreground">A Sprout on Mars</span>
        </p>

        {/* What I asked the agent for */}
        <div className="flex px-4 pt-4 sm:px-5">
          <p className="text-foreground ml-auto flex max-w-[94%] items-center gap-2.5 rounded-[18px] bg-[var(--turn-you)]/12 py-1.5 pr-1.5 pl-3.5 text-[13px] leading-snug">
            Make it faster-paced: break it into more shots with quicker cuts,
            and add some music.
            <Send className="size-6" />
          </p>
        </div>

        {/* The document, after */}
        <div className="text-foreground/90 space-y-3 px-4 pt-4 pb-5 text-[14px] leading-[1.75] sm:px-5">
          <DocLine by={['you']}>
            <Defines emoji="🏠" type="Place" tag="@Mars" />
            <Made image="doki-mars" shows="Frozen dunes under a pale sky" />
            Endless frozen dunes and dark rocks under a pale sky, a small white
            habitat dome far off.
          </DocLine>
          <DocLine by={['ai']}>
            <Agent>
              <Defines emoji="🧩" type="Object" tag="@Sprout" />
              <Made image="doki-sprout" shows="A tiny green sprout" />A tiny
              green sprout: two round bright-green leaves on a short pale stem,
              the only vivid color in sight.
            </Agent>
          </DocLine>
          <DocLine by={['ai']}>
            <Agent>
              [
              <Music
                aria-label="Music:"
                className="mr-1 inline size-[14px] align-[-2px]"
                strokeWidth={2.25}
              />
              Tense, driving pulse of low synths and hand percussion that builds
              with the storm …]
            </Agent>
          </DocLine>
          <DocLine by={['you', 'ai']}>
            <Made
              image="doki-shot"
              shows="An astronaut walks across frozen dunes as a storm rolls in"
              wide
            />
            <Agent>Wide:</Agent> <Tag>@Ada</Tag> trudges across <Tag>@Mars</Tag>{' '}
            as a storm rolls in behind her{' '}
            <Agent>
              <Runs seconds={2} />, close on her boots crunching through frost{' '}
              <Runs seconds={1} />, close on her visor as she glances back{' '}
              <Runs seconds={1} />
            </Agent>
            .
          </DocLine>
        </div>

        {/* Why a document works as the shared space */}
        <div className="border-border text-muted-foreground grid gap-x-5 gap-y-1.5 border-t px-4 py-3 text-[12.5px] leading-snug sm:grid-cols-3 sm:px-5">
          <p>
            <span className="text-foreground font-medium">Legible.</span> I can
            read what the agent changed.
          </p>
          <p>
            <span className="text-foreground font-medium">Editable.</span> I can
            change any of it.
          </p>
          <p>
            <span className="text-foreground font-medium">Executable.</span> The
            same text makes the film.
          </p>
        </div>
      </div>
    </Figure>
  )
}

// -----------------------------------------------------------------------------
// The cards of figures 6 and 7: a question, and its answers to pick from
// -----------------------------------------------------------------------------

/**
 * A card that opens under the word or blank it is about. It starts at the
 * word's left edge, and moves left as far as it must to stay inside the
 * figure's stage.
 */
function Pop({ width, children }: { width: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [shift, setShift] = useState(0)
  useLayoutEffect(() => {
    const pop = ref.current
    const stage = pop?.closest('[data-stage]')
    if (!pop || !stage) return
    const over =
      pop.getBoundingClientRect().left +
      width -
      (stage.getBoundingClientRect().right - 12)
    setShift(over > 0 ? -over : 0)
  }, [width])
  return (
    <motion.div
      ref={ref}
      data-pop
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
      className="absolute top-full left-0 z-20 pt-2"
      style={{ width, marginLeft: shift }}
    >
      <div className="border-border bg-popover text-popover-foreground rounded-[var(--radius-xl)] border p-3 text-left text-[13px] leading-snug font-normal shadow-lg">
        {children}
      </div>
    </motion.div>
  )
}

function Ask({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <p className="text-muted-foreground mb-2.5 flex items-baseline justify-between gap-3 text-[12.5px]">
      <span>{children}</span>
      {aside}
    </p>
  )
}

/** One answer to pick. The chosen one is filled in, whoever chose it */
function Chip({
  on,
  onClick,
  children,
  cell,
  className = '',
  style,
}: {
  on: boolean
  onClick: () => void
  children: ReactNode
  /** A cell of a grid of answers, rather than a pill in a row of them */
  cell?: boolean
  className?: string
  style?: CSSProperties
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      style={style}
      className={`cursor-pointer px-2.5 text-[12px] leading-4 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
        cell ? 'rounded-[10px] py-2 text-center' : 'rounded-full py-1'
      } ${
        on
          ? 'bg-foreground text-background'
          : 'bg-popover text-muted-foreground hover:text-foreground shadow-[0_0_0_1px_var(--border)]'
      } ${className}`}
    >
      {children}
    </button>
  )
}

/** Closes whatever card is open when a press lands outside every word, blank and card */
function useCloseOutside(open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return
    const onPress = (event: PointerEvent) => {
      if (!(event.target as Element).closest('[data-anchor]')) close()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('pointerdown', onPress)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPress)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, close])
}

/** The quiet button under a replay: play it again, or have it filled in */
function StageButton({
  onClick,
  disabled,
  children,
}: {
  onClick: () => void
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="text-muted-foreground hover:text-foreground flex cursor-pointer items-center gap-1.5 rounded-sm text-[12px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default disabled:opacity-40 disabled:hover:text-current"
    >
      {children}
    </button>
  )
}

// -----------------------------------------------------------------------------
// Figure 6: Feedforward
// -----------------------------------------------------------------------------

const REQUEST = 'Plan a week in Japan with my kids.'

// From the recorded run of the demo's "Plan a family trip" example: what the AI
// asked about each word, its answers, and which one it guessed (the first)
const REGIONS = [
  { label: 'Tokyo and Kanto', left: 112, top: 30 },
  { label: 'Hokkaido', left: 128, top: 2 },
  { label: 'Hiroshima and west', left: 44, top: 58 },
  { label: 'Kyoto and Osaka', left: 78, top: 86 },
  { label: 'Okinawa', left: 10, top: 114 },
]
const AGES = [3, 6, 9, 12, 15]
const AGE_GUESS = 2

type WordKey = 'japan' | 'kids'

/**
 * The request, cut where its underlined words start and end. Each part knows
 * where it starts, and how much must be typed for it to have landed: the
 * character after it, since a word isn't finished until the next key.
 */
const PARTS = (() => {
  const parts: { text: string; word?: WordKey }[] = [
    { text: 'Plan a week in ' },
    { text: 'Japan', word: 'japan' },
    { text: ' with my ' },
    { text: 'kids', word: 'kids' },
    { text: '.' },
  ]
  let start = 0
  return parts.map((part) => {
    const placed = {
      ...part,
      start,
      landsAt: Math.min(start + part.text.length + 1, REQUEST.length),
    }
    start += part.text.length
    return placed
  })
})()

/** Types `text` a character at a time once `play` is true; `replay` starts it over */
function useTyping(text: string, play: boolean, instant: boolean) {
  const [typed, setTyped] = useState(0)
  const [run, setRun] = useState(0)
  useEffect(() => {
    if (!play) return
    if (instant) {
      setTyped(text.length)
      return
    }
    setTyped(0)
    let count = 0
    let timer: ReturnType<typeof setTimeout>
    const step = () => {
      count += 1
      setTyped(count)
      if (count >= text.length) return
      // A person's pace: a beat after each word, a little unevenness between keys
      const pause = text[count - 1] === ' ' ? 95 : 46 + ((count * 7) % 3) * 16
      timer = setTimeout(step, pause)
    }
    timer = setTimeout(step, 450)
    return () => clearTimeout(timer)
  }, [text, play, instant, run])
  const replay = useCallback(() => setRun((n) => n + 1), [])
  return { typed, done: typed >= text.length, replay }
}

/** A word the AI underlined, and the card that opens under it */
function Marked({
  text,
  landed,
  yours,
  open,
  instant,
  onHover,
  onLeave,
  onPress,
  children,
}: {
  /** As much of the word as is typed so far */
  text: string
  /** The whole word is typed, so the AI can mark it */
  landed: boolean
  /** The reader changed its answer */
  yours: boolean
  open: boolean
  instant: boolean
  onHover: () => void
  onLeave: () => void
  onPress: () => void
  /** Its card */
  children: ReactNode
}) {
  // The dashes march for a moment while the AI works out what to ask
  const ready = useSettled(landed, instant ? 0 : 900)
  if (!landed) return <span>{text}</span>
  return (
    <span
      data-anchor
      className="relative inline-block"
      onPointerEnter={(event) => {
        if (ready && event.pointerType === 'mouse') onHover()
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') onLeave()
      }}
    >
      <button
        type="button"
        disabled={!ready}
        aria-expanded={open}
        onClick={onPress}
        data-state={yours ? 'yours' : ready ? 'guess' : 'wait'}
        className={`turn-mark rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 ${
          ready ? 'cursor-pointer' : ''
        } ${open ? 'bg-foreground/[0.07]' : ''}`}
      >
        {text}
      </button>
      {open && children}
    </span>
  )
}

export function FeedforwardFigure() {
  const stage = useRef<HTMLDivElement>(null)
  const inView = useInView(stage, { once: true, amount: 0.5 })
  const instant = useReducedMotion() ?? false
  const { typed, done, replay } = useTyping(REQUEST, inView, instant)

  const [region, setRegion] = useState(0)
  const [age, setAge] = useState(AGE_GUESS)
  const [yours, setYours] = useState<WordKey[]>([])
  // Which word's card is open, and whether a press (not a passing hover) opened it
  const [open, setOpen] = useState<{ word: WordKey; pinned: boolean } | null>(
    null,
  )
  const touched = useRef(false)

  // The line above the box arrives once the sentence is finished; then the
  // first card opens by itself, to show there is something under the words
  const planned = useSettled(done, instant ? 0 : 500)
  const hint = useSettled(done, instant ? 300 : 1500)
  useEffect(() => {
    if (hint && !touched.current) setOpen({ word: 'japan', pinned: true })
  }, [hint])

  const close = useCallback(() => setOpen(null), [])
  useCloseOutside(open !== null, close)

  const mark = (word: WordKey) => ({
    yours: yours.includes(word),
    open: open?.word === word,
    instant,
    onHover: () => {
      touched.current = true
      setOpen((now) => (now?.pinned ? now : { word, pinned: false }))
    },
    onLeave: () => setOpen((now) => (now?.pinned ? now : null)),
    onPress: () => {
      touched.current = true
      setOpen((now) =>
        now?.word === word && now.pinned ? null : { word, pinned: true },
      )
    },
  })
  const choose = (word: WordKey) =>
    setYours((words) => (words.includes(word) ? words : [...words, word]))

  return (
    <Figure
      number={6}
      fixed={false}
      caption={
        <>
          A simplified replay of Feedforward. While you type, the AI underlines
          the words that leave a decision open, and the line above the box says
          what kind of answer it plans. The questions and answers come from a
          recorded run of the live demo, on a longer version of this request.
        </>
      }
    >
      <div
        ref={stage}
        data-stage
        className={`relative flex min-h-[368px] flex-col px-4 pt-5 pb-4 sm:px-6 ${STAGE}`}
      >
        {/* What the answer will be, above the box */}
        <p className="text-muted-foreground mb-2.5 flex h-6 items-center gap-2 pl-1 text-[14px]">
          {planned && (
            <motion.span
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="flex items-center gap-2"
            >
              <span aria-hidden="true">🗺️</span>
              <span>
                You want{' '}
                <span className="turn-mark text-foreground" data-state="guess">
                  a day-by-day itinerary
                </span>
                .
              </span>
            </motion.span>
          )}
        </p>

        {/* The message box */}
        <div className="border-border bg-secondary rounded-[22px] border px-4 pt-3.5 pb-2.5 shadow-xs">
          <div className="text-foreground min-h-[26px] text-[15px] leading-[26px]">
            {typed === 0 && (
              <span className="text-muted-foreground/70">Ask anything</span>
            )}
            {PARTS.map((part) => {
              const text = part.text.slice(0, Math.max(0, typed - part.start))
              if (!part.word) return <span key={part.start}>{text}</span>
              const word = part.word
              return (
                <Marked
                  key={word}
                  text={text}
                  landed={typed >= part.landsAt}
                  {...mark(word)}
                >
                  {word === 'japan' ? (
                    <Pop width={278}>
                      <Ask>Which part?</Ask>
                      <div className="relative h-[142px] rounded-[10px] [background-image:radial-gradient(circle,var(--border)_1px,transparent_1.2px)] [background-size:11px_11px]">
                        {REGIONS.map((place, i) => (
                          <Chip
                            key={place.label}
                            on={region === i}
                            onClick={() => {
                              setRegion(i)
                              if (i !== 0) choose('japan')
                            }}
                            className="absolute"
                            style={{ left: place.left, top: place.top }}
                          >
                            {place.label}
                          </Chip>
                        ))}
                      </div>
                    </Pop>
                  ) : (
                    <Pop width={236}>
                      <Ask
                        aside={
                          <span className="text-foreground font-medium tabular-nums">
                            {AGES[age]}
                          </span>
                        }
                      >
                        How old are they?
                      </Ask>
                      <div className="relative flex h-6 items-center justify-between px-1">
                        <span className="bg-border absolute inset-x-1 top-1/2 h-0.5 -translate-y-1/2 rounded-full" />
                        {AGES.map((years, i) => (
                          <button
                            key={years}
                            type="button"
                            aria-label={`${years} years old`}
                            aria-pressed={age === i}
                            onClick={() => {
                              setAge(i)
                              if (i !== AGE_GUESS) choose('kids')
                            }}
                            className="relative grid size-6 cursor-pointer place-items-center rounded-full focus-visible:outline-2"
                          >
                            <span
                              className={
                                age === i
                                  ? 'bg-foreground size-4 rounded-full shadow-sm'
                                  : 'bg-muted-foreground/60 size-1.5 rounded-full'
                              }
                            />
                          </button>
                        ))}
                      </div>
                    </Pop>
                  )}
                </Marked>
              )
            })}
            {!done && (
              <span
                aria-hidden="true"
                className="turn-caret bg-foreground ml-px inline-block h-[18px] w-[1.5px] translate-y-[3px]"
              />
            )}
          </div>
          <div className="mt-2.5 flex items-center justify-between">
            <Plus
              aria-hidden="true"
              className="text-muted-foreground size-[18px]"
              strokeWidth={1.75}
            />
            <Send className="size-8" />
          </div>
        </div>

        {/* What to try, in the room the cards open into */}
        <p
          className={`text-muted-foreground/80 mt-6 text-center text-[12.5px] transition-opacity duration-300 ${
            hint && open === null ? '' : 'opacity-0'
          }`}
        >
          Hover or tap an underlined word to see what the AI assumed, and change
          it.
        </p>

        {/* What the two lines mean, and the way to see it typed again */}
        <div className="text-muted-foreground mt-auto flex items-center justify-between pt-4 text-[12px]">
          <span className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <i className="turn-mark inline-block w-5" data-state="guess" />
              its guess
            </span>
            <span className="flex items-center gap-1.5">
              <i className="turn-mark inline-block w-5" data-state="yours" />
              your choice
            </span>
          </span>
          <StageButton
            disabled={!done}
            onClick={() => {
              touched.current = false
              setOpen(null)
              setYours([])
              setRegion(0)
              setAge(AGE_GUESS)
              replay()
            }}
          >
            <RotateCcw aria-hidden="true" className="size-3" />
            Replay
          </StageButton>
        </div>
      </div>
    </Figure>
  )
}

// -----------------------------------------------------------------------------
// Figure 7: Leaving Blanks
// -----------------------------------------------------------------------------

/** A blank as the post's own sentences show one: empty, with its faint hint */
export function Blank({ children }: { children: ReactNode }) {
  return (
    <span className="border-foreground/40 text-muted-foreground/70 border-b px-1">
      {children}
    </span>
  )
}

// From the recorded run of the demo's "Plan Dad's birthday dinner" example: the
// request, the first sentence of the answer, its three blanks and their
// answers, and the four toasts. The menus and shopping lists are shortened to
// one line each, and written here for the dishes the recording didn't cover.
const DINNER_REQUEST =
  'Plan my dad’s 60th birthday dinner at home: a menu, a shopping list, and a short toast I can give. It should sound like me, not like a card.'

const GUESTS = [4, 6, 8, 12, 16]

/** What to buy for one guest: a weight in lb, or a count */
type Buy = [name: string, each: number, unit: 'lb' | 'count']

const FOODS: {
  label: string
  emoji: string
  /** As it reads inside the sentence */
  says: string
  menu: string
  buy: Buy[]
}[] = [
  {
    label: 'Steakhouse classics',
    emoji: '🥩',
    says: 'steakhouse classics',
    menu: 'Shrimp cocktail, ribeye with roasted potatoes, and cheesecake.',
    buy: [
      ['ribeye steaks', 1, 'count'],
      ['potatoes', 0.5, 'lb'],
      ['shrimp', 0.25, 'lb'],
    ],
  },
  {
    label: 'Italian',
    emoji: '🍝',
    says: 'Italian',
    menu: 'Bruschetta, slow-baked lasagna, and tiramisu.',
    buy: [
      ['ground beef', 0.25, 'lb'],
      ['lasagna noodles', 0.125, 'lb'],
      ['balls of burrata', 0.375, 'count'],
    ],
  },
  {
    label: 'Comfort food',
    emoji: '🍲',
    says: 'comfort food',
    menu: 'Pot roast with mashed potatoes, mac and cheese, and apple pie.',
    buy: [
      ['chuck roast', 0.5, 'lb'],
      ['potatoes', 0.5, 'lb'],
      ['apples', 0.75, 'count'],
    ],
  },
  {
    label: 'BBQ',
    emoji: '🍖',
    says: 'BBQ',
    menu: 'Smoked brisket, corn on the cob with slaw, and peach cobbler.',
    buy: [
      ['brisket', 0.5, 'lb'],
      ['ears of corn', 1, 'count'],
      ['peaches', 0.75, 'count'],
    ],
  },
  {
    label: 'Seafood',
    emoji: '🦞',
    says: 'seafood',
    menu: 'Shrimp cocktail, lobster tails with lemon butter, and key lime pie.',
    buy: [
      ['lobster tails', 1, 'count'],
      ['shrimp', 0.25, 'lb'],
      ['lemons', 0.5, 'count'],
    ],
  },
  {
    label: 'Mexican',
    emoji: '🌮',
    says: 'Mexican',
    menu: 'Guacamole, carnitas tacos, and tres leches cake.',
    buy: [
      ['pork shoulder', 0.5, 'lb'],
      ['tortillas', 3, 'count'],
      ['avocados', 0.5, 'count'],
    ],
  },
]

// Warm or funny, across; short or longer, down
const TONES = [
  {
    label: 'Short and warm',
    toast:
      'Dad, sixty years in, and you’re still the person I call first. Happy birthday.',
  },
  {
    label: 'Short and funny',
    toast:
      'Dad, sixty looks great on you. Honestly, so does the grill you won’t let anyone else touch.',
  },
  {
    label: 'Longer and warm',
    toast:
      'Dad, I’ve been thinking about what you taught me without ever making a speech about it. Mostly it’s how to show up, and you always have.',
  },
  {
    label: 'Longer and funny',
    toast:
      'Dad, in sixty years you’ve given us great advice, terrible puns, and one legendary road trip we still can’t talk about. Thank you for all of it.',
  },
]

/** What the recorded example filled in: 8 people, Italian, short and funny */
const RECORDED = { guests: 2, food: 1, tone: 1 }

type BlankKey = keyof typeof RECORDED
/** Which answer each blank holds, by its place among the answers */
type Filled = Record<BlankKey, number>
type Fills = Record<BlankKey, number | null>
type Section = 'menu' | 'list' | 'toast'

const EMPTY: Fills = { guests: null, food: null, tone: null }
const BLANKS: BlankKey[] = ['guests', 'food', 'tone']
/** The parts of the answer that were written from each blank */
const WRITTEN_FROM: Record<BlankKey, Section[]> = {
  guests: ['list'],
  food: ['menu', 'list'],
  tone: ['toast'],
}
const COUNT = ['', 'One more blank', 'Fill in the two blanks']
/** The parts of the answer that wait for the blanks, and how long each will be */
const UNWRITTEN = [
  ['Menu', '52%'],
  ['Shopping list', '64%'],
  ['Your toast', '58%'],
] as const

const shoppingList = (food: number, guests: number) =>
  FOODS[food].buy
    .map(([name, each, unit]) =>
      unit === 'lb'
        ? `${Math.max(0.5, Math.round(each * guests * 2) / 2)} lb ${name}`
        : `${Math.ceil(each * guests)} ${name}`,
    )
    .join(', ')

/** A blank in the answer: empty until the reader picks, then theirs */
function BlankSlot({
  hint,
  value,
  open,
  waiting,
  onPress,
  children,
}: {
  hint: string
  value: string | null
  open: boolean
  /** The answer has stopped until this is filled */
  waiting: boolean
  onPress: () => void
  /** Its card */
  children: ReactNode
}) {
  return (
    <span data-anchor className="relative inline-block">
      <button
        type="button"
        aria-expanded={open}
        aria-label={value ? `${hint}: ${value}` : `Blank: ${hint}`}
        onClick={onPress}
        className={`cursor-pointer rounded-t-[3px] border-b px-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
          value
            ? 'border-foreground text-foreground'
            : `border-foreground/40 text-muted-foreground hover:text-foreground ${waiting ? 'animate-pulse' : ''}`
        } ${open ? 'bg-foreground/[0.07]' : ''}`}
      >
        {value ?? hint}
      </button>
      {open && children}
    </span>
  )
}

/** A part of the answer that goes on from the blanks, dimmed while it is rewritten */
function Written({
  title,
  rewriting,
  children,
}: {
  title: string
  rewriting: boolean
  children: ReactNode
}) {
  return (
    <motion.p
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    >
      <span className="text-foreground font-medium">{title}</span>{' '}
      <span
        className={`transition-opacity duration-200 ${rewriting ? 'opacity-30' : ''}`}
      >
        {children}
      </span>
      {rewriting && (
        <span className="text-muted-foreground ml-2 animate-pulse text-[12px]">
          Rewriting
        </span>
      )}
    </motion.p>
  )
}

export function BlanksFigure() {
  const instant = useReducedMotion() ?? false
  const [fills, setFills] = useState<Fills>(EMPTY)
  // What the rest of the answer was last written from: nothing, until every
  // blank is filled
  const [written, setWritten] = useState<Filled | null>(null)
  const [rewriting, setRewriting] = useState<Section[]>([])
  const [open, setOpen] = useState<BlankKey | null>(null)
  const [filling, setFilling] = useState(false)
  const latest = useRef(fills)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  /** Counts the rewrites, so that only the last one started ends them */
  const rewrites = useRef(0)

  const later = (ms: number, run: () => void) => {
    timers.current.push(setTimeout(run, instant ? 0 : ms))
  }
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const close = useCallback(() => setOpen(null), [])
  useCloseOutside(open !== null, close)

  const empty = BLANKS.filter((key) => fills[key] === null).length
  const continuing = empty === 0 && written === null

  const fill = (key: BlankKey, value: number) => {
    const next = { ...latest.current, [key]: value }
    latest.current = next
    setFills(next)
    setOpen(null)
    if (BLANKS.some((blank) => next[blank] === null)) return
    if (written === null) {
      // The last blank: the answer goes on from where it stopped
      later(800, () => setWritten(latest.current as Filled))
    } else {
      // A change: only what was written from this blank is written again
      const rewrite = ++rewrites.current
      setRewriting((sections) => [
        ...new Set([...sections, ...WRITTEN_FROM[key]]),
      ])
      later(750, () => {
        if (rewrite !== rewrites.current) return
        setWritten(latest.current as Filled)
        setRewriting([])
      })
    }
  }

  const reset = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    latest.current = EMPTY
    setFills(EMPTY)
    setWritten(null)
    setRewriting([])
    setOpen(null)
    setFilling(false)
  }

  /** Fills the blanks one by one, as the recorded example does */
  const fillForMe = () => {
    setFilling(true)
    const todo = BLANKS.filter((key) => latest.current[key] === null)
    todo.forEach((key, i) =>
      later(350 + i * 650, () => {
        // Unless the reader got to it first
        if (latest.current[key] === null) fill(key, RECORDED[key])
      }),
    )
    later(350 + todo.length * 650, () => setFilling(false))
  }

  const slot = (key: BlankKey) => ({
    open: open === key,
    waiting: written === null,
    onPress: () => setOpen((now) => (now === key ? null : key)),
  })

  return (
    <Figure
      number={7}
      fixed={false}
      caption={
        <>
          A simplified replay of Leaving Blanks. Fill in the three blanks, and
          the answer goes on in the same turn. Then change one: with a different
          number of guests, the menu stays and only the shopping list is
          rewritten. The request and the blanks come from a recorded run of the
          live demo; the menus and lists are shortened for this figure.
        </>
      }
    >
      <div
        data-stage
        className={`relative flex min-h-[352px] flex-col px-4 pt-5 pb-4 sm:px-6 ${STAGE}`}
      >
        {/* What was asked */}
        <p className="bg-foreground/[0.06] text-foreground ml-auto max-w-[88%] rounded-[18px] px-4 py-2.5 text-[14px] leading-snug sm:max-w-[78%]">
          {DINNER_REQUEST}
        </p>

        {/* The answer, up to its blanks */}
        <div className="text-foreground/90 mt-5 text-[14.5px] leading-[28px]">
          Here&rsquo;s the plan for a dinner for{' '}
          <BlankSlot
            hint="how many"
            value={
              fills.guests === null ? null : `${GUESTS[fills.guests]} people`
            }
            {...slot('guests')}
          >
            <Pop width={262}>
              <Ask>How many guests?</Ask>
              <div className="flex flex-wrap gap-1.5">
                {GUESTS.map((guests, i) => (
                  <Chip
                    key={guests}
                    on={fills.guests === i}
                    onClick={() => fill('guests', i)}
                  >
                    {guests}
                  </Chip>
                ))}
              </div>
            </Pop>
          </BlankSlot>
          , built around{' '}
          <BlankSlot
            hint="his favorite food"
            value={fills.food === null ? null : FOODS[fills.food].says}
            {...slot('food')}
          >
            <Pop width={296}>
              <Ask>What does Dad love to eat?</Ask>
              <div className="flex flex-wrap gap-1.5">
                {FOODS.map((food, i) => (
                  <Chip
                    key={food.label}
                    on={fills.food === i}
                    onClick={() => fill('food', i)}
                  >
                    <span aria-hidden="true">{food.emoji}</span> {food.label}
                  </Chip>
                ))}
              </div>
            </Pop>
          </BlankSlot>
          , with a toast that sounds{' '}
          <BlankSlot
            hint="the tone"
            value={
              fills.tone === null ? null : TONES[fills.tone].label.toLowerCase()
            }
            {...slot('tone')}
          >
            <Pop width={268}>
              <Ask
                aside={
                  <span className="text-muted-foreground/80 text-[11px]">
                    warm ↔ funny
                  </span>
                }
              >
                How should the toast sound?
              </Ask>
              <div className="grid grid-cols-2 gap-1.5">
                {TONES.map((tone, i) => (
                  <Chip
                    key={tone.label}
                    on={fills.tone === i}
                    onClick={() => fill('tone', i)}
                    cell
                  >
                    {tone.label}
                  </Chip>
                ))}
              </div>
            </Pop>
          </BlankSlot>
          .
        </div>

        {/* Where it stopped, and how it goes on */}
        {written === null ? (
          <>
            <p
              className={`text-muted-foreground mt-2 text-[12.5px] ${continuing ? 'animate-pulse' : ''}`}
            >
              {continuing
                ? 'Continuing'
                : `${COUNT[empty] ?? 'Fill in the three blanks'} and I’ll go on.`}
            </p>
            {/* The rest of the answer, not written yet */}
            <div
              aria-hidden="true"
              className={`mt-4 space-y-3.5 ${continuing ? 'animate-pulse' : ''}`}
            >
              {UNWRITTEN.map(([title, width]) => (
                <p key={title} className="flex items-center gap-3 text-[14px]">
                  <span className="text-muted-foreground/60 font-medium">
                    {title}
                  </span>
                  <span
                    className="bg-foreground/[0.07] h-2.5 rounded-full"
                    style={{ width }}
                  />
                </p>
              ))}
            </div>
          </>
        ) : (
          <div className="text-foreground/75 mt-3 space-y-2.5 text-[14px] leading-relaxed">
            <Written title="Menu." rewriting={rewriting.includes('menu')}>
              {FOODS[written.food].menu}
            </Written>
            <Written
              title={`Shopping list for ${GUESTS[written.guests]}.`}
              rewriting={rewriting.includes('list')}
            >
              {shoppingList(written.food, GUESTS[written.guests])}.
            </Written>
            <Written
              title="Your toast."
              rewriting={rewriting.includes('toast')}
            >
              &ldquo;{TONES[written.tone].toast}&rdquo;
            </Written>
          </div>
        )}

        <div className="mt-auto flex items-center justify-end pt-4">
          {empty > 0 ? (
            <StageButton disabled={filling} onClick={fillForMe}>
              Fill them in for me
            </StageButton>
          ) : (
            <StageButton disabled={written === null} onClick={reset}>
              <RotateCcw aria-hidden="true" className="size-3" />
              Start over
            </StageButton>
          )}
        </div>
      </div>
    </Figure>
  )
}

// -----------------------------------------------------------------------------
// Figure 8: one request, three ways
// -----------------------------------------------------------------------------

// The strip on the demos' home page ("Chat is still a walkie-talkie")
const TYPING: Span = { at: 0, len: 26, say: 'typing', send: true }

const WAYS: Way[] = [
  {
    name: 'Today',
    does: 'Guesses after you send',
    reads:
      'two turns. You type and send, the AI guesses wrong, you correct it and send again, and it answers again',
    you: [TYPING, { at: 53, len: 26, say: '“no, I meant…”', send: true }],
    ai: [
      { at: 28, len: 23, say: 'a wrong guess' },
      { at: 81, len: 19, say: 'again' },
    ],
  },
  {
    // Its plan shows up under your words as you type, and the answer follows it
    name: 'Feedforward',
    does: 'Shows its plan as you type',
    reads:
      'one turn. While you type, the AI shows its plan; you send once, and the answer is right the first time',
    you: [TYPING],
    ai: [{ at: 28, len: 27, say: 'right the first time' }],
    aiTicks: [5, 10, 15, 20],
  },
  {
    // It writes up to the blanks and waits; you fill them, a click each, and it goes on
    name: 'Leaving Blanks',
    does: 'Leaves blanks for you',
    reads:
      'one turn. You type and send, the AI writes up to its blanks, you fill each with a click, and it goes on',
    you: [TYPING],
    ai: [
      { at: 28, len: 21, say: 'leaves blanks' },
      { at: 61, len: 20, say: 'goes on' },
    ],
    youTicks: [52, 55, 58],
  },
]

export function TurnsFigure() {
  return (
    <Figure
      number={8}
      caption={
        <>
          One request, three ways. Today, a wrong guess costs you a second turn.
          With Feedforward, the AI shows its plan while you type, and the answer
          is right the first time. With Leaving Blanks, you fill each blank with
          a click, and the answer goes on. Each send is one turn, so both demos
          need one where today&rsquo;s chat needs two.
        </>
      }
    >
      <Ways ways={WAYS} label={156} lane={28}>
        <span className="flex items-center gap-1.5">
          <Send className="size-4" />
          each send is a turn
        </span>
        <span className="flex items-center gap-1.5">
          <i className="bg-foreground/40 h-3 w-[3px] rounded-full" />
          <span>a glance or a click</span>
        </span>
      </Ways>
    </Figure>
  )
}
