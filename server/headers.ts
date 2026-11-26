import { readFileSync } from 'node:fs'

// Use the same static header rules locally and on Cloudflare Pages.
const rules: { pattern: string; headers: Record<string, string> }[] = []
for (const line of readFileSync(new URL('../dist/_headers', import.meta.url), 'utf8').split(/\r?\n/)) {
  if (!line.trim() || line.trimStart().startsWith('#')) continue
  if (line.startsWith('/')) rules.push({ pattern: line.trim(), headers: {} })
  else {
    const colon = line.indexOf(':')
    if (colon > 0 && rules.length) rules.at(-1)!.headers[line.slice(0, colon).trim()] = line.slice(colon + 1).trim()
  }
}
export function headersForPath(path: string): Record<string, string> {
  const headers: Record<string, string> = {}
  for (const rule of rules) {
    if (rule.pattern.endsWith('*') ? path.startsWith(rule.pattern.slice(0, -1)) : path === rule.pattern) Object.assign(headers, rule.headers)
  }
  return headers
}
