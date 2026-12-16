// What the page says about each demo, in one place: the tab, the title, the one-line hint, the readout of each beat
// and the text alternative. build.mjs writes it into index.html and meta.js; the scenes read their beat times from it,
// so a readout always changes on the frame its beat starts.

export type Beat = { at: number; readout: string }
export type Meta = {
  id: string
  n: string
  tab: string
  title: string
  hint: string
  /** Milliseconds; the scene holds its last frame from the last beat to here. */
  duration: number
  beats: Beat[]
  /** A short name for the scene's frame, for assistive technology */
  label: string
  alt: string
}

/** Design sizes, in stage pixels. The wide scene is the computer; the compact one is drawn for a phone column. The
 * film always draws the compact scene, so its type stays large enough to read on a phone: beside the title in the
 * landscape frame, under it in the portrait one. */
export const WIDE = { width: 1100, height: 620 }
export const COMPACT = { width: 340, height: 500 }
export const FILM_WIDE = { width: 640, height: 560 }
export const FILM_TALL = { width: 420, height: 500 }
/** Below this container width the page shows the compact scene. */
export const COMPACT_BELOW = 900

/** The scenes are authored on the times below and played this much slower, so every readout has time to be read. */
export const PACE = 1.5

const AUTHORED: Meta[] = [
  {
    id: 'ladder',
    label: 'Agency answering an agent from your rules and your team',
    n: '01',
    tab: 'Ask Each Other',
    title: 'Your Agents Ask Each Other First',
    hint: "Watch where the agent's question goes",
    duration: 12600,
    beats: [
      { at: 0, readout: 'An agent needs a wording it should not guess' },
      { at: 2600, readout: 'Agency checks your own rules first: nothing on it' },
      { at: 4800, readout: 'Then it asks your writing team' },
      { at: 7200, readout: 'The answer comes back with where it came from' },
      { at: 9400, readout: 'The question never reached you' },
    ],
    alt:
      'An agent writing the e-mail for a failed payment needs its exact wording. Instead of asking you, it checks with Agency. Your own rules say nothing about it, so Agency asks your writing team, which answers with the line and the rule it comes from. The agent uses it, and nothing waits for you in the Agency pane.',
  },
  {
    id: 'queue',
    label: 'Agency answering a question in one click',
    n: '02',
    tab: 'One Queue',
    title: 'One Queue, One Click',
    hint: 'Every question arrives with its predicted answer',
    duration: 12800,
    beats: [
      { at: 0, readout: 'Every question from every agent lands in one list' },
      { at: 1800, readout: 'The first button is the answer Agency predicts you will give' },
      { at: 3800, readout: 'One click answers it, and the prediction is scored' },
      { at: 7000, readout: 'The agent gets your answer and carries on' },
    ],
    alt:
      'The Agency pane holds two questions from your agents. The first one holds up an agent: keep spreadsheet rows that have no client e-mail? Its first button is the answer Agency predicts: yes, ask for it before the first invoice. One click answers it, and the prediction is marked right. The agent receives the answer and carries on with the import. The pricing question stays for you.',
  },
  {
    id: 'autonomy',
    label: 'Agency learning a domain until it decides alone',
    n: '03',
    tab: 'Earned Autonomy',
    title: 'Autonomy Is Earned, Domain by Domain',
    hint: 'Five right in a row, two of them blind',
    duration: 14400,
    beats: [
      { at: 0, readout: 'Each answer you give checks the prediction Agency made' },
      { at: 2200, readout: 'Design: 4 right in a row' },
      { at: 5000, readout: 'Asked blind: you answered without seeing its guess. Design decides alone' },
      { at: 8600, readout: 'About 1 choice in 5 still comes back to you, at random' },
      { at: 11000, readout: 'Money, legal, pricing and production never unlock' },
    ],
    alt:
      'The Learning view of the Agency pane lists each domain with how often Agency predicted your answer and its current run. Two of your design answers match its predictions; for the second you answered without seeing its guess. Design reaches five right in a row and switches to decides alone, with about one choice in five still sent back to you at random. The agent then makes a design choice alone and says so. Money, legal, pricing and production stay with you, whatever their record.',
  },
  {
    id: 'guard',
    label: 'Agency holding a release until your yes',
    n: '04',
    tab: 'Release Guard',
    title: 'Releases Wait for Your Yes',
    hint: 'Watch an agent try to put your code live',
    duration: 14200,
    beats: [
      { at: 0, readout: 'An agent finishes a feature and tries to release it' },
      { at: 2400, readout: 'Agency holds it before anything goes live' },
      { at: 4600, readout: 'The question waits for you, never answered in bulk' },
      { at: 7000, readout: 'You say yes, then confirm' },
      { at: 9800, readout: 'Your yes lets this one release run, within the hour' },
    ],
    alt:
      'An agent finishes a feature and tries to release it to your customers. Agency holds it: a release needs your yes. The question appears in the Agency pane, for you alone. A click on Yes asks you to confirm, and a click on Confirm: Yes answers it. The agent receives your yes and releases, once, within the hour; the next release will need a new yes.',
  },
]

export const META: Meta[] = AUTHORED.map((m) => ({ ...m, duration: Math.round(m.duration * PACE), beats: m.beats.map((b) => ({ ...b, at: Math.round(b.at * PACE) })) }))

export const byId = (id: string) => META.find((m) => m.id === id)
