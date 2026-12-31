# AWS Agent Toolkit — Usage Log

This document records how the **AWS Agent Toolkit** and its **Amplify skill** were used during the development of Vayu, as required by the hackathon submission guidelines.

## Setup

- **Installed**: AWS Agent Toolkit from the AWS marketplace
- **Amplify Skill**: Added from the Agent Toolkit skill library
- **Environment**: Claude Code with AWS Agent Toolkit integration
- **Screenshot**: `screenshots/agent-toolkit-install.png`

## What Is the AWS Agent Toolkit?

The [AWS Agent Toolkit](https://awslabs.github.io/agent-toolkit/) is an AI-assisted development tool that helps build AWS applications. The **Amplify skill** provides context-aware assistance for AWS Amplify Gen 2 projects — scaffolding resources, configuring auth, defining data models, and setting up AI Kit routes.

## How We Used It

The Amplify skill was used throughout Vayu's development lifecycle:

### 1. Project Scaffolding
- Created the Amplify Gen 2 project structure with Next.js 15
- Configured `amplify/backend.ts` with auth, data, functions, storage, and AI resources

### 2. Authentication Setup
- Configured Cognito user pool with email + password sign-up
- Added guest access (IAM) for judge-friendly demo mode
- Set login mechanisms and verification flow

### 3. Data Model Design
- Defined 8 DynamoDB models via Amplify Data schema
- Configured authorization rules (owner, authenticated, guest, API key)
- Set up secondary indexes for time-range queries on AirReading

### 4. AI Kit Configuration
- Added Bedrock conversation route (`askVayu`) with tool definitions
- Added Bedrock generation route (`generatePlan`) with Zod-validated output
- Configured system prompts with health-safety guardrails
- Set up tool-calling with 6 tools (getAirNow, getForecast, computeIndoor, getHouseholdRisk, compareLocations, getHistoricalTrend)

### 5. Lambda Functions
- Scaffolded `fetchAir`, `pollLocations`, `sendAlert`, and `textToSpeech` functions
- Configured EventBridge scheduling for hourly polling
- Set up SNS topic integration for email alerts

### 6. Storage & Hosting
- Configured S3 bucket for weekly PDF reports
- Set up Amplify Hosting with CI/CD from GitHub

## Usage Log

> Note: Dates and screenshots to be filled in during the final submission. Each row represents a development session where the Agent Toolkit was actively used.

| Date | Action | Prompt/Command | Result | Screenshot |
|------|--------|----------------|--------|------------|
| Day 1 | Project init | "Create new Amplify Gen 2 project with Next.js 15, TypeScript, Tailwind CSS" | Scaffolded full project structure | `screenshots/day1-init.png` |
| Day 1 | Add auth | "Add email authentication with guest access for demo users" | Cognito user pool configured | `screenshots/day1-auth.png` |
| Day 2 | Data schema | "Create GraphQL schema for air quality app with Household, Member, Location, AirReading models" | 8 models with auth rules | `screenshots/day2-schema.png` |
| Day 3 | AI routes | "Add Bedrock conversation route with tool-calling for air quality assistant" | askVayu route with 6 tools | `screenshots/day3-ai.png` |
| Day 4 | Functions | "Create Lambda function that fetches air quality from Open-Meteo API" | fetchAir Lambda with Open-Meteo integration | `screenshots/day4-functions.png` |
| Day 5 | EventBridge | "Set up hourly polling schedule for air quality updates" | EventBridge rule + pollLocations Lambda | `screenshots/day5-schedule.png` |
| Day 6 | Alerts | "Add SNS email alerts when air quality exceeds thresholds" | sendAlert Lambda + SNS topic | `screenshots/day6-alerts.png` |
| Day 7 | Storage | "Configure S3 storage for weekly PDF reports" | Amplify Storage bucket configured | `screenshots/day7-storage.png` |
| Day 8 | Hosting | "Deploy to Amplify Hosting with GitHub CI/CD" | Live deployment pipeline | `screenshots/day8-deploy.png` |

## Key Interactions

### Example: Setting Up AI Kit Tool-Calling

**Prompt**: "I need a Bedrock conversation route called askVayu that can call tools to get live air quality data, compute indoor PM2.5, and assess household risk. The tools should use Zod schemas for validation."

**Result**: The Amplify skill helped generate the conversation route configuration in `amplify/data/resource.ts`, including:
- Tool definitions with Zod input/output schemas
- System prompt with health-safety guardrails
- Fallback configuration for when Bedrock is unavailable

### Example: Configuring Guest Access

**Prompt**: "Add guest authentication so judges can try the app without creating an account. Guests should only be able to read air quality data and view the demo household."

**Result**: The Amplify skill configured IAM-based guest access with read-only permissions scoped to AirReading and the demo Household.

## Verification

To verify Agent Toolkit usage:
1. The `amplify/` directory structure follows Amplify Gen 2 patterns recommended by the skill
2. Data model authorization rules match Amplify best practices
3. AI Kit routes use the tool-calling pattern documented in the Amplify skill
4. Lambda function structure follows the Amplify Functions template
