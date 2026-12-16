import type { EngineInterface } from 'claude-code'

// Where the session is now. Its project root follows /cd, a host's directory change and a worktree move; the folder
// handed to session.start does not. Read each time, never kept, so a session that moves to another project moves
// the pane with it: its title, its queue and its clicks.
export async function here($: EngineInterface): Promise<string> {
  try {
    const root = await $.session.root()
    if (root) return root
  } catch {
    // An engine without the project root: the session's directory is the next best answer.
  }
  return $.session.cwd()
}
