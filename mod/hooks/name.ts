// The project's name in the pane's title: the folder of the main repository, each word capitalised.
// agency-mode reads "Agency Mode", my_shop reads "My Shop".
export function displayName(folder: string): string {
  return folder
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

export function paneTitle(main: string): string {
  const folder = main.replace(/\/+$/, '').split('/').pop() ?? ''
  const name = displayName(folder)
  return name ? `Agency · ${name}` : 'Agency'
}
