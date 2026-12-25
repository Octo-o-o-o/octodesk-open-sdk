# WeFlow Read-Only Collaboration Guide (`@octodesk/open-sdk`)

This guide illustrates how an external workflow collaborator (such as WeFlow or an external AI agent) integrates with OctoDesk in strictly **read-only / human-gated** mode without ever receiving raw customer document body text or bypassing OctoDesk approval gates.

## 1. Security & Boundary Principles

1. **Sanitized Metadata Only**: Call `POST /api/integrations/v1/verify/rule-check` and `GET /api/integrations/v1/verify/artifacts/:id` (or MCP tools `octodesk.verify.rule_check` and `octodesk.verify.artifact_receipt`) to verify structure, SHA-256 digests, signatures, and matched/failed rule IDs. Raw document content is NEVER returned (`bodyTextOmitted: true`).
2. **Human-Gated Foreground Triggering**: When an external system event requires follow-up inside OctoDesk, sign the request with HMAC-SHA256 (`X-OctoDesk-Signature`, `X-OctoDesk-Timestamp`, `X-OctoDesk-Idempotency-Key`) and submit to `POST /api/integrations/v1/inbound-events` with `humanGateRequired: true` and an allowed action (`create_todo`, `trigger_human_gated_colleague`, `trigger_human_gated_sop`, or `trigger_human_gated_delegation`).
3. **Zero Direct External Writes**: Inbound events cannot directly mutate external systems or auto-approve actions; all writebacks run inside OctoDesk's governed approval and ActionLedger reconciliation pipeline.

## 2. Minimal Flow

1. External system detects a synthetic order or document milestone.
2. External system calls `OctoDeskOpenClient.verifyRuleCheck(...)` to confirm rule-pack structural compliance using only the SHA-256 hash and rule IDs.
3. External system calls `OctoDeskOpenClient.sendInboundEvent(...)` with an idempotency key to create a human-gated review task in OctoDesk.
4. A human reviewer inside OctoDesk inspects the artifact under their own RBAC/ACL grants and signs off.
