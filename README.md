# Vayu — Your Family's Air Quality Guardian

> Live pollution data for any city on Earth. Personalized health plans. Alerts before the air gets bad.

**[Live Demo](https://main.d1cxjvktuw7wto.amplifyapp.com)** | **[Demo Video](TODO)** | **[Article](docs/ARTICLE.md)**

`104 tests passing` · `0 TypeScript errors` · `13 AWS services` · `10+ languages`

Built for the [Amplify Your Ideas Hackathon](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae) — **Social Good** category.

## Screenshots

| Landing | Dashboard | Ask Vayu |
|:-:|:-:|:-:|
| ![Landing](docs/screenshots/landing.png) | ![Dashboard](docs/screenshots/dashboard.png) | ![Chat](docs/screenshots/chat.png) |

| Setup Wizard | Daily Plan | Dark Mode |
|:-:|:-:|:-:|
| ![Setup](docs/screenshots/setup.png) | ![Plan](docs/screenshots/plan.png) | ![Dark](docs/screenshots/dashboard-dark.png) |

## Try It Now (No Sign-up)

Guest mode loads a **Delhi demo household** — Aarav (5 yr, child) and Grandma (70, asthma) — with live AQI data. Click **"Try Demo (No Sign-up)"** on the landing page. Judges can explore everything — dashboard, Ask Vayu AI, daily plans, what-if simulator — without creating an account.

## What It Does

Vayu is a family air quality guardian that:

- **Shows live air quality for any city on Earth** using Open-Meteo / Copernicus CAMS satellite data
- **AI assistant (Ask Vayu)** with visible tool-calling — every answer is grounded in real-time data, not hallucinated
- **Generates personalized daily plans** per family member (asthma, pregnancy, child, elderly)
- **Proactive email alerts** when air quality crosses danger thresholds for your family
- **Works in 10+ languages** with Amazon Polly read-aloud for accessibility
- **Auto-detects local AQI standard** (US EPA, India CPCB, Europe EEA, China MEE)

## "AI Explains, Code Computes"

Every number in Vayu comes from **tested TypeScript math** in [`packages/engine/`](packages/engine/). The AI only narrates — it never invents a number. When Amazon Bedrock is unavailable, a **rule-based fallback** generates plans from the same engine, so the app never goes dark.

This pattern — deterministic computation + AI narration — means:
- Numbers are auditable and reproducible
- AI hallucination cannot change health-critical data
- The app works even when the AI backend is down

## Architecture

```
                    ┌─────────────────────────────────────┐
                    │          Amplify Hosting             │
                    │       (CloudFront CDN)               │
                    └──────────────┬──────────────────────┘
                                   │
                    ┌──────────────▼──────────────────────┐
                    │      Next.js 15 (App Router)         │
                    │      React 19 + Tailwind CSS v4      │
                    └──┬──────────┬──────────┬────────────┘
                       │          │          │
              ┌────────▼───┐ ┌───▼────┐ ┌───▼──────────┐
              │  Amplify    │ │Amplify │ │  Amplify     │
              │  Auth       │ │ Data   │ │  AI Kit      │
              │ (Cognito)   │ │(AppSync│ │ (Bedrock)    │
              │             │ │+ DDB)  │ │              │
              └─────────────┘ └───┬────┘ └──────┬───────┘
                                  │             │
                           ┌──────▼─────┐ ┌────▼────────────┐
                           │ DynamoDB   │ │ Bedrock Nova 2   │
                           │ (8 tables) │ │ Lite + Guardrails│
                           └────────────┘ └─────────────────┘

              ┌──────────────────────────────────────────────┐
              │              Lambda Functions                  │
              ├──────────┬───────────┬──────────┬────────────┤
              │fetchAir  │pollLocs   │sendAlert │textToSpeech│
              │(Open-    │(EventBr.  │(SNS      │(Polly      │
              │ Meteo)   │ hourly)   │ email)   │ TTS)       │
              └──────────┴───────────┴──────────┴────────────┘
```

## AWS Services Used (13+)

| Service | Purpose | Free Tier |
|---------|---------|-----------|
| **Amplify Hosting** | CI/CD + CloudFront CDN | 1000 build min/mo |
| **Amplify Auth** (Cognito) | Email + guest authentication | 50K MAU |
| **Amplify Data** (AppSync + DynamoDB) | GraphQL API + real-time subscriptions | 250K req/mo |
| **Amplify AI Kit** | Bedrock generation + conversation routes | — |
| **Amplify Functions** (Lambda) | Air data fetch, hourly poll, alerts, TTS | 1M req/mo |
| **Amplify Storage** (S3) | Weekly PDF reports | 5 GB |
| **Amazon Bedrock** | Nova 2 Lite (tool-calling AI) | Pay per token |
| **Bedrock Guardrails** | Block health misinformation | — |
| **Amazon SNS** | Email alerts when air gets dangerous | 1K emails/mo |
| **Amazon EventBridge** | Hourly air quality polling scheduler | 14M events/mo |
| **Amazon Polly** | Read-aloud in 10+ languages | 5M chars/mo |
| **Amazon Translate** | Multilingual AI output | 2M chars/mo |
| **Amazon CloudWatch** | Alarms + structured logging | 10 alarms |

## AWS Agent Toolkit

The Amplify skill in AWS Agent Toolkit was used throughout development. See [docs/AGENT_TOOLKIT.md](docs/AGENT_TOOLKIT.md) for the full usage log with screenshots.

## Quick Start

```bash
git clone https://github.com/vv8446931264-max/vayu.git
cd vayu
npm install
```

```bash
npx ampx sandbox
```

```bash
npm run dev
```

Open http://localhost:3000. Click **"Continue as Guest"** for an instant demo.

### Prerequisites

- Node.js 18+
- AWS account with Bedrock model access (us-east-1)
- [AWS Amplify CLI](https://docs.amplify.aws/gen2/start/quickstart/)

## Guest Mode

No sign-up required. Guest mode pre-loads a **Delhi demo household** with two members whose health conditions trigger different risk levels at the same AQI:

- **Aarav** (5, child) — outdoor play and school commute scenario
- **Grandma** (70, asthma + elderly) — indoor safety and medication timing

Live air quality data loads automatically for Delhi (or your detected city).

## Key Features

### Live Dashboard
Real-time AQI gauge, pollutant breakdown (PM2.5, PM10, O3, NO2, SO2, CO), 24-hour trend chart, weather conditions, and cigarette equivalence — all updating via GraphQL subscriptions.

### Ask Vayu (AI Assistant)
Conversational AI with **visible tool-calling**. Ask "Is it safe for my asthmatic son to play outside?" and watch Vayu call `getAirNow`, `getHouseholdRisk`, and `computeIndoor` in real time — then narrate a grounded answer.

### Personalized Daily Plans
AI-generated plans tailored to each family member's health conditions, age, and sensitivity. Plans include outdoor windows, indoor tips, commute advice, and exercise recommendations.

### Proactive Alerts
EventBridge polls air quality hourly. When conditions cross a family member's risk threshold, SNS sends an email alert with specific advice — before they check the app.

### Indoor Air Model
Real-time indoor PM2.5 estimation based on outdoor levels, ventilation, cooking fuel, air purifier, and room volume. Interactive what-if slider: change parameters and see the impact instantly.

## Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, Tailwind CSS v4, TypeScript 5.7
- **Backend**: AWS Amplify Gen 2 (Auth, Data, AI Kit, Functions, Storage, Hosting)
- **AI**: Amazon Bedrock Nova 2 Lite with tool-calling + Guardrails
- **Engine**: Pure TypeScript math library ([`packages/engine/`](packages/engine/)) — AQI calculation (4 standards), indoor PM2.5, risk assessment, best outdoor windows, cigarette equivalence, smog-trap detection
- **Data**: [Open-Meteo Air Quality API](https://open-meteo.com/) (Copernicus CAMS, global, free)
- **Testing**: Vitest (unit), Playwright (e2e), axe-core (accessibility)
- **CI**: GitHub Actions (lint, type-check, test, gitleaks)

## Data Sources

- **Air quality**: [Open-Meteo](https://open-meteo.com/) using Copernicus Atmosphere Monitoring Service (CAMS) data — CC-BY 4.0
- **AQI standards**: US EPA, India CPCB, Europe EEA, China MEE breakpoint tables
- **Health guidance**: [WHO Air Quality Guidelines 2021](https://www.who.int/publications/i/item/9789240034228)
- **Cigarette equivalence**: Berkeley Earth methodology

## Documentation

- [Architecture](docs/ARCHITECTURE.md) — system design, data flow, AI architecture
- [Security](docs/SECURITY.md) — authentication, authorization, input validation, AI safety
- [Limitations](docs/LIMITATIONS.md) — honest constraints and trade-offs
- [Agent Toolkit](docs/AGENT_TOOLKIT.md) — AWS Agent Toolkit usage log
- [Hackathon Article](docs/ARTICLE.md) — submission article (950 words)

## Acknowledgment

Vayu builds on domain knowledge from [Saans](https://github.com/vv8446931264-max/saans), my earlier air quality prototype built on AWS Lambda + Bedrock. The architecture, features, and codebase are entirely new — built from scratch on AWS Amplify Gen 2.

## License

MIT
