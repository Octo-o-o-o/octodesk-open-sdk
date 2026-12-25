/**
 * Example: Office Artifact Receipt Verification via OctoDesk Open SDK.
 *
 * Retrieves sanitized receipt metadata (hash, signature status, rule IDs) for a generated
 * DOCX/XLSX/PPTX artifact without reading raw customer document content.
 */

import { OctoDeskOpenClient, type SanitizedArtifactReceipt } from '../src/client'

export async function inspectOfficeArtifactReceipt(input: {
  readonly baseUrl: string
  readonly integrationToken: string
  readonly artifactId: string
  readonly fetchImpl?: typeof fetch
}): Promise<SanitizedArtifactReceipt> {
  const client = new OctoDeskOpenClient({
    baseUrl: input.baseUrl,
    integrationToken: input.integrationToken,
    ...(input.fetchImpl ? { fetchImpl: input.fetchImpl } : {}),
  })

  return client.getVerifiedArtifactMetadata(input.artifactId)
}
