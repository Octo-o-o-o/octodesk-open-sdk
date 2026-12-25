/**
 * Thin AgentSkills (`SKILL.md`) frontmatter parser and SHA-256 content pinning adapter.
 */

import crypto from 'node:crypto'

export interface ParsedAgentSkillManifest {
  readonly skillId: string
  readonly name: string
  readonly version: string
  readonly manualOnly: boolean
  readonly allowedTools: readonly string[]
  readonly contentSha256: string
}

export function parseAgentSkillMarkdown(markdown: string): ParsedAgentSkillManifest {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(markdown)
  if (!match) {
    throw new Error('SKILL.md must begin with YAML frontmatter delimited by ---')
  }
  const frontmatter = match[1]!
  const meta = new Map<string, string>()
  for (const line of frontmatter.split(/\r?\n/)) {
    const idx = line.indexOf(':')
    if (idx <= 0) continue
    const key = line.slice(0, idx).trim()
    const value = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '')
    meta.set(key, value)
  }

  const skillId = meta.get('skillId') ?? meta.get('id') ?? ''
  const name = meta.get('name') ?? skillId
  const version = meta.get('version') ?? '0.1.0'
  if (!skillId) {
    throw new Error('SKILL.md frontmatter requires "skillId" or "id"')
  }
  const allowedToolsRaw = meta.get('allowedTools') ?? ''
  const allowedTools = allowedToolsRaw
    .replace(/^\[|\]$/g, '')
    .split(',')
    .map((s) => s.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean)

  return {
    skillId,
    name,
    version,
    manualOnly: meta.get('manualOnly') === 'true',
    allowedTools,
    contentSha256: crypto.createHash('sha256').update(markdown, 'utf8').digest('hex'),
  }
}
