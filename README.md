# OctoDesk Open SDK (`@octodesk/open-sdk`)

> **Status**: Public `v0.1.0` release (Apache-2.0, zero external runtime dependencies, source-synchronized from OctoDesk `0.3.7` `878e95f61`).

## Included Modules

- **`src/client.ts`**: Zero-dependency typed client for OctoDesk Integrations API v1 (`POST /api/integrations/v1/inbound-events`, `POST /api/integrations/v1/verify/rule-check`, `GET /api/integrations/v1/verify/artifacts/:id`, `POST /api/integrations/v1/search`, `POST /api/integrations/v1/data/ask`).
- **`src/adapters/openapi.ts`**: Thin OpenAPI 3.1 operation catalog for read-only verification and human-gated inbound event dispatch.
- **`src/adapters/mcp.ts`**: MCP read-only verification tool descriptors returning ONLY sanitized metadata (`structureValid`, `signatureStatus`, `receiptId`, `contentSha256`, `ruleIds`, `bodyTextOmitted: true`).
- **`src/adapters/agentSkills.ts`**: AgentSkills `SKILL.md` frontmatter parser & manifest helper (`manualOnly`, `allowedTools`, SHA-256 content pinning).
- **`examples/`**:
  - `chinese-official-doc-verify.ts`: Chinese official-document (GB/T 9704) read-only rule-check example.
  - `office-artifact-verify.ts`: Office artifact metadata & receipt verification example.
  - `weflow-readonly-collab.md`: WeFlow read-only collaboration guide.
  - `public-eval-samples.json`: Sanitized synthetic public evaluation cases (zero customer data).
