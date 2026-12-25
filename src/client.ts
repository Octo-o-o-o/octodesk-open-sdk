/**
 * Thin zero-dependency typed client for OctoDesk Integrations API v1 (D-E3 / D-F2).
 */

import crypto from 'node:crypto'

export interface OctoDeskOpenClientOptions {
  readonly baseUrl: string
  readonly integrationToken?: string
  readonly inboundWebhookSecret?: string
  readonly fetchImpl?: typeof fetch
}

export interface InboundEventRequest {
  readonly orgId: string
  readonly eventType: string
  readonly sourceSystem: string
  readonly routeAction:
    | 'create_todo'
    | 'trigger_human_gated_colleague'
    | 'trigger_human_gated_sop'
    | 'trigger_human_gated_delegation'
  readonly targetId: string
  readonly summary: string
  readonly externalRefId?: string
  readonly humanGateRequired: true
  readonly metadata?: Readonly<Record<string, string | number | boolean | null>>
}

export interface InboundEventReceipt {
  readonly eventId: string
  readonly orgId: string
  readonly routeAction: string
  readonly targetId: string
  readonly humanGateRequired: true
  readonly directExternalWriteAllowed: false
  readonly idempotencyKey: string
  readonly deduplicated: boolean
  readonly acceptedAt: string
  readonly receiptDigestSha256: string
}

export interface VerifyRuleCheckRequest {
  readonly rulePackId: string
  readonly artifactHashSha256: string
  readonly declaredRuleIds: readonly string[]
  readonly primitivesUsed?: readonly string[]
  readonly signatureEd25519Base64?: string
  readonly includeRawBody?: false
}

export interface SanitizedRuleCheckResponse {
  readonly verified: boolean
  readonly structureValid: boolean
  readonly signatureStatus: 'verified' | 'unsigned' | 'invalid'
  readonly receiptId: string
  readonly rulePackId: string
  readonly contentSha256: string
  readonly matchedRuleIds: readonly string[]
  readonly failedRuleIds: readonly string[]
  readonly bodyTextOmitted: true
  readonly checkedAt: string
}

export interface SanitizedArtifactReceipt {
  readonly artifactId: string
  readonly kind: string
  readonly contentSha256: string
  readonly signatureStatus: 'verified' | 'unsigned' | 'invalid'
  readonly receiptDigestSha256: string
  readonly ruleIds: readonly string[]
  readonly bodyTextOmitted: true
  readonly verifiedAt: string
}

export function signInboundWebhookPayload(
  secret: string,
  timestampSeconds: number,
  rawBody: string,
): string {
  const hex = crypto
    .createHmac('sha256', secret)
    .update(`${timestampSeconds}.${rawBody}`)
    .digest('hex')
  return `sha256=${hex}`
}

export class OctoDeskOpenClient {
  private readonly baseUrl: string
  private readonly fetchImpl: typeof fetch

  constructor(private readonly options: OctoDeskOpenClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '')
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch
  }

  async sendInboundEvent(
    payload: InboundEventRequest,
    idempotencyKey: string,
    timestampSeconds: number = Math.floor(Date.now() / 1000),
  ): Promise<InboundEventReceipt> {
    if (!this.options.inboundWebhookSecret) {
      throw new Error('inboundWebhookSecret is required to sign inbound events')
    }
    const rawBody = JSON.stringify(payload)
    const signature = signInboundWebhookPayload(
      this.options.inboundWebhookSecret,
      timestampSeconds,
      rawBody,
    )
    const res = await this.fetchImpl(`${this.baseUrl}/api/integrations/v1/inbound-events`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-octodesk-timestamp': String(timestampSeconds),
        'x-octodesk-signature': signature,
        'x-octodesk-idempotency-key': idempotencyKey,
      },
      body: rawBody,
    })
    if (!res.ok) {
      throw new Error(`Inbound event failed with HTTP ${res.status}`)
    }
    return (await res.json()) as InboundEventReceipt
  }

  async verifyRuleCheck(request: VerifyRuleCheckRequest): Promise<SanitizedRuleCheckResponse> {
    if (!this.options.integrationToken) {
      throw new Error('integrationToken is required for read-only verification endpoints')
    }
    const res = await this.fetchImpl(`${this.baseUrl}/api/integrations/v1/verify/rule-check`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${this.options.integrationToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ ...request, includeRawBody: false }),
    })
    if (!res.ok) {
      throw new Error(`verifyRuleCheck failed with HTTP ${res.status}`)
    }
    return (await res.json()) as SanitizedRuleCheckResponse
  }

  async getVerifiedArtifactMetadata(artifactId: string): Promise<SanitizedArtifactReceipt> {
    if (!this.options.integrationToken) {
      throw new Error('integrationToken is required for read-only verification endpoints')
    }
    const res = await this.fetchImpl(
      `${this.baseUrl}/api/integrations/v1/verify/artifacts/${encodeURIComponent(artifactId)}`,
      {
        method: 'GET',
        headers: { authorization: `Bearer ${this.options.integrationToken}` },
      },
    )
    if (!res.ok) {
      throw new Error(`getVerifiedArtifactMetadata failed with HTTP ${res.status}`)
    }
    return (await res.json()) as SanitizedArtifactReceipt
  }
}
