import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  OCTODESK_OPEN_SDK_OPERATIONS,
  OCTODESK_VERIFY_MCP_TOOLS,
  OctoDeskOpenClient,
  parseAgentSkillMarkdown,
  signInboundWebhookPayload,
} from '../src/index'
import { verifyChineseOfficialDocMetadata } from '../examples/chinese-official-doc-verify'
import { inspectOfficeArtifactReceipt } from '../examples/office-artifact-verify'

const SDK_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function walkSdkFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist') continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkSdkFiles(full))
    else if (entry.isFile()) out.push(full)
  }
  return out
}

describe('@octodesk/open-sdk client, adapters, examples & automated leak-check (D-E3)', () => {
  it('signs inbound events with HMAC-SHA256 and calls read-only verification examples cleanly', async () => {
    const calls: Array<{ url: string; headers: Record<string, string>; body?: string }> = []
    const mockFetch: typeof fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input)
      calls.push({
        url,
        headers: (init?.headers as Record<string, string>) ?? {},
        body: typeof init?.body === 'string' ? init.body : undefined,
      })
      if (url.endsWith('/inbound-events')) {
        return new Response(
          JSON.stringify({
            eventId: 'inb_1',
            orgId: 'org-demo',
            routeAction: 'create_todo',
            targetId: 'inbox',
            humanGateRequired: true,
            directExternalWriteAllowed: false,
            idempotencyKey: 'idem-1',
            deduplicated: false,
            acceptedAt: '2026-12-25T12:00:00Z',
            receiptDigestSha256: 'a'.repeat(64),
          }),
          { status: 202 },
        )
      }
      if (url.endsWith('/verify/rule-check')) {
        return new Response(
          JSON.stringify({
            verified: true,
            structureValid: true,
            signatureStatus: 'unsigned',
            receiptId: 'vrf_1',
            rulePackId: 'gbt9704-official-doc-starter',
            contentSha256: 'b'.repeat(64),
            matchedRuleIds: ['GBT9704-PAGE-MARGIN'],
            failedRuleIds: [],
            bodyTextOmitted: true,
            checkedAt: '2026-12-25T12:00:00Z',
          }),
          { status: 200 },
        )
      }
      return new Response(
        JSON.stringify({
          artifactId: 'art_1',
          kind: 'office_docx',
          contentSha256: 'c'.repeat(64),
          signatureStatus: 'verified',
          receiptDigestSha256: 'd'.repeat(64),
          ruleIds: ['OFFICE-SCHEMA-OK'],
          bodyTextOmitted: true,
          verifiedAt: '2026-12-25T12:00:00Z',
        }),
        { status: 200 },
      )
    }) as typeof fetch

    const client = new OctoDeskOpenClient({
      baseUrl: 'https://api.example.invalid',
      inboundWebhookSecret: 'demo-hmac-secret',
      integrationToken: 'demo-token',
      fetchImpl: mockFetch,
    })

    const inboundRes = await client.sendInboundEvent(
      {
        orgId: 'org-demo',
        eventType: 'order.created',
        sourceSystem: 'erp',
        routeAction: 'create_todo',
        targetId: 'inbox',
        summary: 'Synthetic order review task',
        humanGateRequired: true,
      },
      'idem-1',
      1766664000,
    )
    expect(inboundRes.humanGateRequired).toBe(true)
    expect(calls[0]!.headers['x-octodesk-signature']).toBe(
      signInboundWebhookPayload('demo-hmac-secret', 1766664000, calls[0]!.body!),
    )

    const officialDoc = await verifyChineseOfficialDocMetadata({
      baseUrl: 'https://api.example.invalid',
      integrationToken: 'demo-token',
      syntheticContentBytes: new TextEncoder().encode('Synthetic GB/T 9704 test bytes'),
      fetchImpl: mockFetch,
    })
    expect(officialDoc.verified).toBe(true)
    expect(officialDoc.bodyTextOmitted).toBe(true)

    const officeReceipt = await inspectOfficeArtifactReceipt({
      baseUrl: 'https://api.example.invalid',
      integrationToken: 'demo-token',
      artifactId: 'art_1',
      fetchImpl: mockFetch,
    })
    expect(officeReceipt.bodyTextOmitted).toBe(true)
    expect(officeReceipt.signatureStatus).toBe('verified')
  })

  it('exposes OpenAPI, MCP read-only, and AgentSkills SKILL.md adapters', () => {
    expect(OCTODESK_OPEN_SDK_OPERATIONS.every((op) => op.exposesCustomerBodyText === false)).toBe(true)
    expect(OCTODESK_VERIFY_MCP_TOOLS.every((t) => t.annotations.readOnlyHint === true)).toBe(true)

    const parsed = parseAgentSkillMarkdown(
      [
        '---',
        'skillId: skill.official-doc.check',
        'name: Official Doc Checker',
        'version: 1.0.0',
        'manualOnly: true',
        'allowedTools: [octodesk.verify.rule_check, octodesk.verify.artifact_receipt]',
        '---',
        '# Instructions',
        'Verify document metadata without reading body text.',
      ].join('\n'),
    )
    expect(parsed.skillId).toBe('skill.official-doc.check')
    expect(parsed.manualOnly).toBe(true)
    expect(parsed.allowedTools).toEqual([
      'octodesk.verify.rule_check',
      'octodesk.verify.artifact_receipt',
    ])
    expect(parsed.contentSha256).toMatch(/^[0-9a-f]{64}$/)
  })

  it('passes automated leak-check & governance compliance (private:true, zero deps, LICENSE/NOTICE/SBOM, zero secrets/customer terms)', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(SDK_ROOT, 'package.json'), 'utf8')) as {
      private?: boolean
      license?: string
      dependencies?: Record<string, string>
      devDependencies?: Record<string, string>
    }
    expect(pkg.private).toBe(true)
    expect(pkg.license).toBe('Apache-2.0')
    expect(pkg.dependencies).toBeUndefined()
    expect(pkg.devDependencies).toBeUndefined()

    expect(fs.existsSync(path.join(SDK_ROOT, 'LICENSE'))).toBe(true)
    expect(fs.existsSync(path.join(SDK_ROOT, 'NOTICE'))).toBe(true)
    const sbom = JSON.parse(fs.readFileSync(path.join(SDK_ROOT, 'SBOM.json'), 'utf8')) as {
      bomFormat: string
      components: unknown[]
    }
    expect(sbom.bomFormat).toBe('CycloneDX')
    expect(sbom.components).toEqual([])

    const forbiddenPatterns: ReadonlyArray<{ name: string; re: RegExp }> = [
      { name: 'PEM private key', re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/ },
      { name: 'OpenAI/provider live key', re: /\bsk-(?:proj-|live-)[A-Za-z0-9_-]{16,}\b/ },
      { name: 'GitHub PAT', re: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/ },
      { name: 'AWS access key', re: /\bAKIA[0-9A-Z]{16}\b/ },
      {
        name: 'Synthetic customer canary',
        re: new RegExp(['__octodesk', '_customer_term_canary__|octodesk-pack-'].join(''), 'i'),
      },
      { name: 'Internal brand leak', re: /\b(?:tianjin-port|eswin|teda)\b/i },
      { name: 'Main-repo .git history leak', re: /refs\/heads\/main|commit [0-9a-f]{40}/ },
    ]

    const selfTestPath = path.resolve(fileURLToPath(import.meta.url))
    const files = walkSdkFiles(SDK_ROOT)
    expect(files.length).toBeGreaterThanOrEqual(10)

    for (const file of files) {
      if (path.resolve(file) === selfTestPath) continue
      const content = fs.readFileSync(file, 'utf8')
      for (const pat of forbiddenPatterns) {
        expect(
          pat.re.test(content),
          `Leak-check violation (${pat.name}) in ${path.relative(SDK_ROOT, file)}`,
        ).toBe(false)
      }
    }
  })
})
