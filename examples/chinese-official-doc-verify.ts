/**
 * Example: Chinese Official Document (GB/T 9704) Read-Only Verification via OctoDesk Open SDK.
 *
 * Only transmits content hash & rule identifiers — never uploads or exposes raw document body text.
 */

import crypto from 'node:crypto'
import { OctoDeskOpenClient, type SanitizedRuleCheckResponse } from '../src/client'

export async function verifyChineseOfficialDocMetadata(input: {
  readonly baseUrl: string
  readonly integrationToken: string
  readonly syntheticContentBytes: Uint8Array
  readonly fetchImpl?: typeof fetch
}): Promise<SanitizedRuleCheckResponse> {
  const client = new OctoDeskOpenClient({
    baseUrl: input.baseUrl,
    integrationToken: input.integrationToken,
    ...(input.fetchImpl ? { fetchImpl: input.fetchImpl } : {}),
  })

  const artifactHashSha256 = crypto
    .createHash('sha256')
    .update(input.syntheticContentBytes)
    .digest('hex')

  return client.verifyRuleCheck({
    rulePackId: 'gbt9704-official-doc-starter',
    artifactHashSha256,
    declaredRuleIds: [
      'GBT9704-PAGE-MARGIN',
      'GBT9704-TITLE-FONT',
      'GBT9704-DOC-NUMBER-FORMAT',
      'GBT9704-FORBIDDEN-TERMS',
    ],
    primitivesUsed: ['field_present', 'field_format', 'forbidden_terms'],
    includeRawBody: false,
  })
}
