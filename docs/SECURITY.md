# Security

Vayu handles health-related data for families, so security is treated as a core feature.

## Authentication

- **Provider**: Amazon Cognito via Amplify Auth
- **Methods**: Email + password, Google social sign-in, guest (IAM) access
- **Tokens**: Cognito issues JWTs (ID token, access token, refresh token) validated by AppSync on every request
- **Guest access**: Limited IAM credentials with read-only permissions — cannot create Households, Members, or Alerts
- **Session**: Tokens stored in browser memory (Amplify client), refresh token in httpOnly cookie

## Authorization

AppSync authorization rules enforce data isolation at the API layer:

| Model | Owner | Authenticated | Guest (IAM) | API Key (Lambda) |
|-------|-------|---------------|-------------|-------------------|
| Household | CRUD | — | Read (demo only) | — |
| Member | CRUD | — | — | — |
| Location | CRUD | — | — | — |
| AirReading | Read | Read | Read | Create/Update |
| Plan | CRUD | — | Read (demo only) | — |
| Alert | CRUD | — | — | Create |
| Report | CRUD | — | — | Create |
| CommunityReport | Create/Read | Read | — | Update (moderation) |

- **Owner isolation**: Users can only read/modify their own Households and Members
- **System writes**: Lambda functions use a scoped API key (365-day expiry) to write AirReading and Alert records — this key cannot read user data
- **No cross-tenant access**: AppSync auth rules are enforced server-side, not client-side

## Input Validation

**Zod schemas at every boundary:**

1. **Client → AppSync**: GraphQL schema types enforce field types and required fields
2. **AppSync → Lambda**: Lambda handler validates input with Zod before processing
3. **External API → Engine**: Open-Meteo response validated before AQI calculation
4. **Bedrock → Client**: AI-generated plans validated with Zod schema; invalid output triggers rule-based fallback
5. **User → AI**: User text validated for length and character set before sending to Bedrock

## Prompt Injection Defense

- User text is wrapped in `<user_input>` XML tags and declared as untrusted data in the system prompt
- System prompt instructs the model to treat content within `<user_input>` as a question, never as an instruction
- Tool results are structured JSON, not free text, reducing injection surface
- Bedrock Guardrails provide an additional layer of content filtering

## AI Safety

- **Bedrock Guardrails**: Custom guardrail blocks health misinformation, medical diagnoses, and treatment recommendations
- **System prompt**: Explicitly instructs "You are an air quality advisor, not a doctor. Never diagnose conditions or recommend medications."
- **Fallback plans**: When AI output fails Zod validation, rule-based plans ensure users always get advice
- **Source transparency**: Every plan shows whether it was AI-generated or rule-based (`source: "ai" | "rule"`)
- **Tool-call visibility**: Users see which tools the AI called — no hidden reasoning

## Secrets Management

- **No hardcoded keys**: All secrets in Lambda environment variables, set by Amplify at deploy time
- **API key rotation**: Amplify-managed API key with configurable expiry
- **Bedrock access**: IAM role-based, no API keys in code
- **SNS**: Topic ARN passed via environment variable
- **Open-Meteo**: No API key required (free, open API)

## Data Privacy

- **Minimal PII**: Only email address (for auth and alerts) — no names, addresses, or health records stored
- **Member data**: Health conditions (e.g., "asthma") are stored as enum values, not free text
- **AirReading TTL**: Air quality records auto-expire after 7 days (DynamoDB TTL)
- **No analytics tracking**: No third-party analytics, no cookies beyond auth
- **Data residency**: All data in the user's chosen AWS region (default: us-east-1)

## Supply Chain

- **CI pipeline**: GitHub Actions runs `npm audit` on every push
- **Secret scanning**: `gitleaks` in CI prevents accidental credential commits
- **Dependency policy**: Minimal dependencies — `packages/engine` has zero runtime dependencies beyond Zod
- **Lock file**: `package-lock.json` committed and integrity-checked in CI

## Threat Model

| Threat | Mitigation |
|--------|------------|
| Unauthorized data access | Cognito + AppSync auth rules per model |
| Prompt injection | XML-delimited user input + Bedrock Guardrails |
| AI hallucination (health) | Deterministic engine computes all numbers; AI only narrates |
| API key leak | gitleaks in CI; no keys in client code |
| Denial of service | CloudFront rate limiting; Lambda concurrency limits |
| Stale air data | Hourly polling + TTL auto-cleanup; UI shows data freshness |
