# Vayu — Deployment Guide

## Prerequisites

1. **AWS Account** with billing alarm set to $5
2. **Bedrock model access** enabled in `us-east-1`:
   - Amazon Nova Lite (`amazon.nova-lite-v1:0`)
   - Go to: AWS Console → Bedrock → Model access → Request access
3. **AWS Agent Toolkit** installed with **Amplify skill**
   - Take a screenshot of the installed skill for your submission

## Step 1: Install Amplify CLI

```bash
npm install -g @aws-amplify/backend-cli
```

## Step 2: Configure AWS Credentials

```bash
aws configure
# Enter your Access Key ID, Secret Access Key, region (us-east-1)
```

## Step 3: Deploy the Amplify Backend

```bash
cd vayu
npx ampx sandbox
```

This deploys:
- Cognito user pool (auth)
- AppSync API + DynamoDB tables (data)
- S3 bucket (storage)
- 4 Lambda functions (fetchAir, pollLocations, sendAlert, textToSpeech)
- AI Kit routes (Bedrock)

Wait for deployment to complete (~5 minutes). It outputs an `amplify_outputs.json` file.

## Step 4: Deploy Frontend to Amplify Hosting

### Option A: Via AWS Console (Recommended)
1. Go to: [AWS Amplify Console](https://console.aws.amazon.com/amplify/)
2. Click **New app** → **Host web app**
3. Select **GitHub** → Authorize → Select `vv8446931264-max/vayu`
4. Branch: `main`
5. Build settings are auto-detected (Next.js)
6. Click **Save and deploy**

### Option B: Via CLI
```bash
npx ampx generate outputs --app-id YOUR_APP_ID --branch main
git add amplify_outputs.json
git commit -m "chore: add amplify outputs"
git push
```

## Step 5: Verify

1. Open the Amplify-provided URL (e.g., `https://main.d1234567.amplifyapp.com`)
2. Click **Try as Guest** — should load Delhi demo data
3. Search for any city — AQI should populate
4. Test **Ask Vayu** — should return tool-call responses
5. Test dark mode toggle

## Step 6: Update README

Replace `https://TODO.amplifyapp.com` in `README.md` with your actual URL.

## Hackathon Submission Checklist

- [ ] Live URL works and loads guest mode
- [ ] Take screenshot of AWS Agent Toolkit with Amplify skill installed
- [ ] Record demo video (< 3 minutes) — script in VAYU_PLAN.md §9
- [ ] Post article on Builder Center (text in docs/ARTICLE.md)
- [ ] Submit on [Builder Center](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae)
  - Title: Vayu — Your Family's Air Quality Guardian
  - Category: Social Good
  - GitHub: https://github.com/vv8446931264-max/vayu
  - Paste live URL
  - Paste demo video link
  - Paste article link

## Free Tier Limits

| Service | Free Tier | Vayu Usage |
|---|---|---|
| Amplify Hosting | 1000 build min/mo | ~5 min per deploy |
| Cognito | 50K MAU | < 100 users |
| AppSync | 250K queries/mo | < 1K queries |
| DynamoDB | 25 GB + 25 RCU/WCU | < 1 MB |
| Lambda | 1M invocations/mo | < 1K invocations |
| Bedrock Nova Lite | Pay per token | ~$0.01/conversation |
| SNS | 1K email/mo | < 100 |
| S3 | 5 GB | < 10 MB |
| EventBridge | Free | Free |
| CloudWatch | 10 metrics | < 5 |

**Estimated cost for hackathon period: $0–$2**
