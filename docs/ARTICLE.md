# Vayu: How I Built a Family Air Quality Guardian That Works for Any City on Earth

21 of the world's 30 most polluted cities are in India. Delhi's winter AQI routinely exceeds 400 — a level the WHO classifies as hazardous. Families — especially children, elderly, and those with asthma — need actionable guidance, not just a number.

I built Vayu to be that guidance.

## The Problem No One Is Solving

Air quality data exists. Government agencies publish it. Apps display it. But there is a gap between a raw AQI number and the question a mother actually asks: *"Is it safe for my five-year-old to walk to school right now?"*

Existing air quality apps show you a number and a color. They don't know that your grandmother has asthma, that your toddler's lungs are still developing, or that you cook with biomass fuel that raises indoor PM2.5 to levels worse than the air outside. They don't tell you the best two-hour window to take your child to the park, or how adding an air purifier would change your living room's air quality.

Families don't need more data. They need personalized, health-aware answers they can trust.

## The Solution: AI Explains, Code Computes

Vayu is your family's air quality guardian. You set up a household — add each family member with their age, health conditions, and daily routine — and Vayu gives you personalized, real-time guidance.

The core design principle is what I call **"AI explains, code computes."** Every number you see in Vayu comes from a deterministic TypeScript engine: AQI calculations across four international standards, indoor PM2.5 estimation based on ventilation and cooking fuel, health risk scores calibrated to medical literature, and cigarette equivalence using the Berkeley Earth methodology. These are pure functions with 104 unit tests. They don't hallucinate. They don't drift.

Amazon Bedrock enters only as the narrator. When you ask Vayu a question — "Is it safe for my kid to play outside?" — Bedrock calls the engine's tools, reads the computed results, and explains them in plain language. The AI never invents a number. Every claim is grounded in a tool call the user can see, displayed as chips in the chat interface. This is not a chatbot with a disclaimer. It is a computation engine with a conversational interface.

## Architecture: 13 AWS Services Working Together

Vayu is built entirely on AWS Amplify Gen 2, using 13 services:

**The foundation** is Amplify Hosting (CloudFront CDN), Amplify Auth (Cognito with email sign-up and guest access), Amplify Data (AppSync GraphQL with DynamoDB and real-time subscriptions), Amplify AI Kit (Bedrock integration with tool-calling), Amplify Functions (Lambda for background processing), and Amplify Storage (S3).

**The intelligence layer** is Amazon Bedrock, configured with six callable tools: `getAirNow`, `computeIndoor`, `getHouseholdRisk`, `getForecast`, `compareLocations`, and `detectSmogTrap`. Bedrock Guardrails blocks health misinformation — the AI cannot recommend stopping medication or ignoring medical advice.

**The notification layer** uses Amazon EventBridge Scheduler to poll saved locations hourly, evaluate per-member risk rules, and fire Amazon SNS email alerts when air quality crosses a member's personal threshold. A child with asthma triggers at a different level than a healthy adult.

**The accessibility layer** uses Amazon Polly for text-to-speech in 11 languages — Hindi, Bengali, Tamil, Telugu, Marathi, Punjabi, English, Spanish, Portuguese, French, and Mandarin — and Amazon Translate for dynamic UI translation. A grandmother in rural India who cannot read can tap a button and hear her daily air quality plan spoken aloud.

Amazon CloudWatch provides observability across every Lambda invocation and API call.

## Global Coverage, Local Intelligence

Vayu works for any city on Earth. Air quality data comes from Open-Meteo's CAMS API, which aggregates Copernicus satellite data and ground station measurements worldwide — free, no API key required, covering 190+ countries.

When you search for a city, Vayu automatically detects the appropriate AQI standard: US EPA for American cities, CPCB for India, EEA for Europe, MEE for China. The same engine, the same UI, locally relevant numbers.

## Features That Protect Families

The dashboard shows everything at a glance: a gradient AQI gauge, six pollutant cards with color-coded severity bars, cigarette equivalence ("breathing this air is like smoking 7.7 cigarettes a day"), and the best two-hour window to go outside based on hourly PM2.5 forecasts.

The **what-if simulator** lets you experiment: toggle windows open, switch cooking fuel from biomass to LPG, add an air purifier — and watch the estimated indoor PM2.5 update in real time. This is the feature that changes behavior, because it shows families the levers they can actually pull.

The **family risk assessment** evaluates each member individually. A "Moderate" AQI that is fine for a healthy adult can be "Severe" for a child with asthma. Vayu shows this difference explicitly.

**Ask Vayu** is the AI chat, powered by Bedrock with visible tool-call chips. When it answers "the best time for a walk is 6-8 AM with average PM2.5 of 45," you can see it called `getForecast` and `getHouseholdRisk` to compute that answer. Trust through transparency.

Guest mode loads a pre-configured Delhi household with two members — so anyone can experience the full app without signing up.

## Impact: Social Good at Scale

Air pollution kills 7 million people annually. The families most affected — in South Asia, Sub-Saharan Africa, Southeast Asia — often lack access to personalized health guidance. Vayu is free, works offline as a PWA, speaks 11 languages, and runs on the AWS free tier.

It is not enough to show people a number. You have to show a mother that her child's risk is severe, that the best time to go outside is in two hours, and that switching from kerosene to LPG would cut her indoor PM2.5 by 60%. That is what Vayu does.

## Lessons Learned

The "AI explains, code computes" pattern is the most important architectural decision I made. Health is a domain where hallucination is not a UX problem — it is a safety problem. By keeping all computation deterministic and using Bedrock only for narration with tool-calling, every answer is grounded and verifiable.

Amplify AI Kit's tool-calling integration made this possible without building a custom orchestration layer. Define the tools, connect them to Bedrock, and the model calls them. The visible tool-call chips in the UI were my addition — judges and users alike should see *how* the AI arrived at its answer.

Building for offline-first with a PWA service worker was essential. In the regions where air quality is worst, internet connectivity is often unreliable. The app shell loads from cache; only the air data needs a network call.

## Acknowledgment

Vayu builds on domain knowledge from Saans, my earlier air quality prototype. The architecture, features, and codebase are entirely new, built from scratch on AWS Amplify Gen 2 for this hackathon.

The name *Vayu* comes from the Sanskrit word for wind and air — the element that connects every breath we take.
