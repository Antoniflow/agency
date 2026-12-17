import type { EngineInterface } from 'claude-code'

import { here } from './here'
import { commonOf, paneTitle, topOf } from './project'

// The pane follows the session. A session can start in one project and move to another (/cd, a host's directory
// change, a worktree move); it can also hop between work folders of the same repository. Each read of the pane asks
// where the session is now; git is asked again only when that folder changed.

export type Spot = {
  // The session's folder now.
  dir: string
  // The top of its work folder: where the project's own files are for this session ('' outside a repository, then
  // the folder itself).
  top: string
  // The main checkout of its repository: the project, the same from every work folder.
  main: string
  // Git's own folder for that repository ('' outside one): written on this machine, never cloned.
  common: string
  // The pane's title for that project.
  title: string
  // The session reached another work folder, or another project, since the last read.
  isNewTop: boolean
  isNewProject: boolean
}

// Where the session is now, from the place it was last read (null the first time). Git is asked again only when the
// session's folder changed. The caller keeps the answer for the next read.
export async function follow($: EngineInterface, last: Spot | null): Promise<Spot> {
  const dir = await here($)
  if (last && last.dir === dir) return { ...last, isNewTop: false, isNewProject: false }
  const top = (await topOf($, dir)) || dir
  const common = await commonOf($, dir)
  const main = (common.endsWith('/.git') ? common.slice(0, -'/.git'.length) : top) || top
  return { dir, top, main, common, title: paneTitle(main), isNewTop: last !== null && last.top !== top, isNewProject: last !== null && last.main !== main }
}

export async function isShown($: EngineInterface, pane: string): Promise<boolean> {
  try {
    return (await $.ui.panes()).some(p => p.id === pane)
  } catch {
    return false
  }
}

// An open pane takes a new title in place; a pane the person closed stays closed.
export async function retitle($: EngineInterface, pane: string, title: string): Promise<void> {
  if (await isShown($, pane)) void $.ui.open({ id: pane, title })
}

// The status line, set again only when its text changes. `shown` is the caller's: what it last set.
export function setStatusText($: EngineInterface, shown: { text: string | undefined | null }, text: string | undefined): void {
  if (text === shown.text) return
  shown.text = text
  $.ui.status(text)
}
