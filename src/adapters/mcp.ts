/**
 * Thin MCP read-only professional verification tool descriptors (D-E3).
 *
 * Guarantees external MCP callers receive ONLY sanitized structural/signature/receipt/hash/rule
 * metadata and NEVER raw customer document body text.
 */

export interface McpToolDescriptor {
  readonly name: string
  readonly description: string
  readonly annotations: {
    readonly readOnlyHint: true
    readonly destructiveHint: false
    readonly idempotentHint: true
  }
  readonly inputSchema: {
    readonly type: 'object'
    readonly required: readonly string[]
    readonly properties: Readonly<Record<string, unknown>>
  }
}

export const OCTODESK_VERIFY_MCP_TOOLS: readonly McpToolDescriptor[] = Object.freeze([
  {
    name: 'octodesk.verify.rule_check',
    description:
      'Run read-only rule-pack structural & signature verification; returns sanitized metadata only (zero raw body text).',
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
    },
    inputSchema: {
      type: 'object',
      required: ['rulePackId', 'artifactHashSha256', 'declaredRuleIds'],
      properties: {
        rulePackId: { type: 'string' },
        artifactHashSha256: { type: 'string', pattern: '^[0-9a-fA-F]{64}$' },
        declaredRuleIds: { type: 'array', items: { type: 'string' } },
        primitivesUsed: { type: 'array', items: { type: 'string' } },
      },
    },
  },
  {
    name: 'octodesk.verify.artifact_receipt',
    description:
      'Fetch sanitized verification receipt metadata (hash, signatureStatus, ruleIds) for a verified artifact.',
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
    },
    inputSchema: {
      type: 'object',
      required: ['artifactId'],
      properties: {
        artifactId: { type: 'string' },
      },
    },
  },
])
