# Architecture

Vayu is a full-stack air quality application built on **AWS Amplify Gen 2** with **Next.js 15** (App Router). This document covers the system design, data flow, and AI architecture.

## System Context

```
┌──────────┐     ┌─────────────────────────────────────────────┐
│  User    │────▶│              Vayu (Amplify)                  │
│ (Browser)│◀────│                                              │
└──────────┘     │  ┌─────────┐ ┌──────────┐ ┌─────────────┐  │
                 │  │ Amplify │ │ Amplify  │ │  Amplify    │  │
                 │  │  Auth   │ │  Data    │ │  AI Kit     │  │
                 │  │(Cognito)│ │(AppSync  │ │ (Bedrock)   │  │
                 │  │         │ │ + DDB)   │ │             │  │
                 │  └─────────┘ └────┬─────┘ └──────┬──────┘  │
                 │                   │              │          │
                 │  ┌────────────────▼──────────────▼───────┐  │
                 │  │         Lambda Functions               │  │
                 │  │  fetchAir │ pollLocations │ sendAlert  │  │
                 │  │  textToSpeech                          │  │
                 │  └─────┬──────────┬──────────┬────────────┘  │
                 └────────┼──────────┼──────────┼──────────────┘
                          │          │          │
                 ┌────────▼───┐ ┌───▼────┐ ┌───▼────────┐
                 │ Open-Meteo │ │  SNS   │ │  Polly     │
                 │ (CAMS API) │ │(email) │ │  (TTS)     │
                 └────────────┘ └────────┘ └────────────┘
```

## Data Models

Eight DynamoDB tables managed by Amplify Data (AppSync):

| Model | Purpose | Key Fields |
|-------|---------|------------|
| **Household** | Family unit | name, aqiStandard, guestDemo |
| **Member** | Family member | name, age, conditions[], sensitivity |
| **Location** | Saved city/place | latitude, longitude, city, country |
| **AirReading** | Cached air data | pollutants, aqi, temperature, timestamp |
| **Plan** | Daily action plan | memberSpecific[], general, source (ai/rule) |
| **Alert** | Triggered notification | type, severity, message, sentVia |
| **Report** | Weekly PDF digest | s3Key, generatedAt |
| **CommunityReport** | User-submitted reports | description, photoKey, moderationStatus |

### Secondary Indexes

- `AirReading`: GSI on `locationId + timestamp` for efficient time-range queries

### Auth Rules

- **Owner**: full CRUD on their own Household, Members, Locations, Plans, Alerts
- **Authenticated**: read access to any AirReading (shared cache)
- **Guest (IAM)**: read-only access to AirReading and demo Household
- **API Key**: system-level write for Lambda functions (fetchAir, pollLocations)

## Data Flow

### 1. Air Quality Pipeline

```
EventBridge (hourly)
  │
  ▼
pollLocations Lambda
  │  queries all saved Locations
  │
  ▼
fetchAir Lambda (per location)
  │  GET open-meteo.com/v1/air-quality
  │  ?latitude=X&longitude=Y
  │  &hourly=pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide
  │  &forecast_days=2
  │
  ▼
Normalize to AirReading
  │  - Convert to local AQI standard (US EPA / CPCB / EEA / MEE)
  │  - Compute sub-indexes per pollutant
  │  - Determine dominant pollutant
  │
  ▼
DynamoDB (via AppSync mutation with API key)
  │
  ▼
AppSync subscription pushes to connected clients
  │
  ▼
Dashboard updates in real time (no polling)
```

### 2. Alert Pipeline

```
pollLocations Lambda (after writing AirReading)
  │
  ▼
For each Household at this Location:
  │  - Load Members with conditions
  │  - Run risk.assess() from @vayu/engine
  │  - Compare to alert thresholds
  │
  ▼
If threshold crossed:
  │  - Create Alert record in DynamoDB
  │  - Publish to SNS topic
  │
  ▼
SNS delivers email to household owner
```

### 3. AI Request Flow (Ask Vayu)

```
User types question
  │
  ▼
Amplify AI Kit conversation route
  │  model: amazon.nova-lite-v2
  │  systemPrompt: health-safety guardrails + persona
  │
  ▼
Bedrock invokes tool-calling loop:
  │  Available tools:
  │  - getAirNow(lat, lon)        → live AQI + pollutants
  │  - getForecast(lat, lon, hrs) → upcoming hours
  │  - computeIndoor(config)      → indoor PM2.5 estimate
  │  - getHouseholdRisk(id)       → per-member risk levels
  │  - compareLocations(ids[])    → side-by-side comparison
  │  - getHistoricalTrend(id, d)  → past N days
  │
  ▼
Each tool call:
  │  1. Validated with Zod schema
  │  2. Executed against @vayu/engine or DynamoDB
  │  3. Result returned to Bedrock
  │  4. Tool-call chip shown in UI (visible reasoning)
  │
  ▼
Bedrock narrates answer using tool results
  │  (never invents numbers)
  │
  ▼
If Bedrock unavailable → rule-based fallback
  │  Same engine functions, template-based narration
```

### 4. Plan Generation

```
generatePlan (Amplify AI Kit generation route)
  │
  ▼
Input: location AirReading + Member[] + preferences
  │
  ▼
Bedrock generates structured plan (Zod-validated output):
  │  {
  │    general: "Overall advice...",
  │    memberSpecific: [
  │      { memberId, advice, outdoorWindows, indoorTips }
  │    ]
  │  }
  │
  ▼
If validation fails or Bedrock unavailable:
  │  → Rule-based plan from @vayu/engine risk levels
  │  → source field set to "rule" (vs "ai")
  │
  ▼
Saved to Plan table, displayed in UI
```

## Engine Architecture (`packages/engine/`)

Pure TypeScript library with zero runtime dependencies (only Zod for validation). Every computation is deterministic and testable.

| Module | Function | Key Logic |
|--------|----------|-----------|
| `aqi.ts` | AQI calculation | 4 standards (EPA, CPCB, EEA, MEE), piecewise-linear breakpoint interpolation |
| `indoor.ts` | Indoor PM2.5 | Steady-state mass balance: outdoor infiltration + source emission - purifier removal - deposition |
| `windows.ts` | Best outdoor windows | Scans 24h forecast, finds lowest-AQI contiguous blocks above minimum duration |
| `risk.ts` | Member risk assessment | Age + conditions + sensitivity matrix → risk level + specific recommendations |
| `cigarette.ts` | Cigarette equivalence | Berkeley Earth formula: cigarettes/day = PM2.5 / 22 |
| `smog-trap.ts` | Inversion detection | Temperature profile analysis: if T increases with altitude → trapped pollutants |

## Security Architecture

See [SECURITY.md](SECURITY.md) for the full security document.

**Key boundaries:**
1. **Auth boundary**: Cognito JWT validated by AppSync before any data access
2. **Data boundary**: DynamoDB auth rules enforce per-owner isolation
3. **AI boundary**: Bedrock Guardrails block health misinformation; Zod validates all AI output
4. **Input boundary**: All user input validated with Zod before reaching Lambda or Bedrock
5. **Prompt boundary**: User text wrapped in `<user_input>` XML tags and declared untrusted

## Scaling Considerations

While this is a hackathon project, the architecture supports production scale:

- **DynamoDB**: auto-scales reads/writes, no connection pooling needed
- **AppSync**: managed GraphQL with built-in caching and subscription fan-out
- **Lambda**: concurrent execution up to account limits
- **CloudFront**: global edge caching for static assets
- **Air data caching**: AirReading records prevent redundant API calls for the same location within the hour
- **EventBridge**: reliable scheduler with retry and dead-letter queue

## Monitoring

- **CloudWatch Alarms**: Bedrock error rate > 5%, Lambda error rate > 1%, DynamoDB throttle events
- **Structured Logging**: JSON logs from all Lambda functions with correlation IDs
- **CloudWatch Dashboard**: single-pane view of system health (Bedrock latency, cache hit rate, alert delivery)
