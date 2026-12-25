/**
 * Thin OpenAPI 3.1 operation descriptor adapter for external integrators.
 */

export interface OpenApiOperationDescriptor {
  readonly operationId: string
  readonly method: 'GET' | 'POST'
  readonly path: string
  readonly authScheme: 'IntegrationToken' | 'InboundWebhookSignature'
  readonly readOnly: boolean
  readonly exposesCustomerBodyText: false
}

export const OCTODESK_OPEN_SDK_OPERATIONS: readonly OpenApiOperationDescriptor[] = Object.freeze([
  {
    operationId: 'ingestInboundEvent',
    method: 'POST',
    path: '/api/integrations/v1/inbound-events',
    authScheme: 'InboundWebhookSignature',
    readOnly: false,
    exposesCustomerBodyText: false,
  },
  {
    operationId: 'verifyRuleCheck',
    method: 'POST',
    path: '/api/integrations/v1/verify/rule-check',
    authScheme: 'IntegrationToken',
    readOnly: true,
    exposesCustomerBodyText: false,
  },
  {
    operationId: 'getVerifiedArtifactMetadata',
    method: 'GET',
    path: '/api/integrations/v1/verify/artifacts/{id}',
    authScheme: 'IntegrationToken',
    readOnly: true,
    exposesCustomerBodyText: false,
  },
])

export function findOpenApiOperation(operationId: string): OpenApiOperationDescriptor | undefined {
  return OCTODESK_OPEN_SDK_OPERATIONS.find((op) => op.operationId === operationId)
}
