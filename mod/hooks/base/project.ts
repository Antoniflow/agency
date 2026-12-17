import type { EngineInterface } from 'claude-code'

// Which project a folder belongs to. A session can sit in the main checkout or in any work folder (git worktree) of a
// repository; the project is the same from each of them, so its name, its title and anything kept for it on this
// machine are read from the main checkout, never from the work folder.

async function git($: EngineInterface, dir: string, args: string[]): Promise<string> {
  try {
    const ran = await $.process.run(['git', '-C', dir, ...args], { timeoutMs: 5_000 })
    return ran.exitCode === 0 ? ran.stdout.trim() : ''
  } catch {
    // No git, or a folder git cannot read: no answer.
    return ''
  }
}

// Git's own folder for the repository holding `dir`, shared by its work folders and never cloned or committed: what
// lives there was written on this machine. '' outside a repository.
export async function commonOf($: EngineInterface, dir: string): Promise<string> {
  const common = await git($, dir, ['rev-parse', '--path-format=absolute', '--git-common-dir'])
  if (common.startsWith('/')) return common
  // A git too old for --path-format answers relative to the folder.
  const plain = await git($, dir, ['rev-parse', '--git-common-dir'])
  return plain === '' ? '' : plain.startsWith('/') ? plain : `${dir.replace(/\/+$/, '')}/${plain}`
}

// The top of the work folder holding `dir`, or '' when `dir` is not in a git repository.
export function topOf($: EngineInterface, dir: string): Promise<string> {
  return git($, dir, ['rev-parse', '--show-toplevel'])
}

// The main checkout of the repository holding `dir`, the same from every work folder of it. A bare or unusual layout,
// or a git too old for the common folder, gives the work folder's own top; '' when `dir` is not in a repository.
export async function mainOf($: EngineInterface, dir: string, top?: string): Promise<string> {
  const common = await git($, dir, ['rev-parse', '--path-format=absolute', '--git-common-dir'])
  if (common.endsWith('/.git')) return common.slice(0, -'/.git'.length)
  return top ?? (await topOf($, dir))
}

// The last folder of a path: the project's name as its owner wrote it.
export function folderOf(path: string): string {
  return path.replace(/\/+$/, '').split('/').pop() ?? ''
}

// The project's name in the pane's title: its folder, each word capitalised. agency-mode reads "Agency Mode",
// my_shop reads "My Shop".
export function displayName(folder: string): string {
  return folder
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

export function paneTitle(main: string): string {
  const name = displayName(folderOf(main))
  return name ? `Agency · ${name}` : 'Agency'
}
