# Vayu: How I Built a Family Air Quality Guardian That Works for Any City on Earth

Picture a mother in Delhi at 6 AM, phone in hand, trying to decide if her five-year-old can walk to school. The AQI app says 285. Is that bad? Bad enough to keep him home? What about her mother-in-law, who has asthma — should she skip her morning walk? And the kerosene stove they cook on — is the air inside actually worse than outside?

She has data. What she doesn't have is an answer.

I built Vayu to be that answer.

## The Gap Between Data and Decision

Air quality apps show you a number and a color. They don't know your grandmother has asthma, that your toddler's lungs are still developing, or that your cooking fuel raises indoor PM2.5 to levels worse than the street outside. They don't find the safest two-hour window for a park visit, or tell you how adding a $40 air purifier would change your living room's air.

Families don't need more data. They need personalized, health-aware answers they can trust — especially when the stakes are a child's lungs.

## The Core Idea: AI Explains, Code Computes

Here is the problem with using AI for health: it hallucinates. And in health, a hallucinated number isn't a UX problem — it's a safety problem.

So I split the system in two. **Every number in Vayu comes from a deterministic TypeScript engine** — AQI calculations across 4 international standards (US EPA, India CPCB, Europe EEA, China MEE), indoor PM2.5 estimation from ventilation and cooking fuel models, health risk scores calibrated to medical literature, cigarette equivalence via the Berkeley Earth methodology. Pure functions. 104 unit tests. They don't drift, they don't guess.

Amazon Bedrock enters only as the narrator. When you ask "Is it safe for my kid to play outside?", Bedrock calls 6 specialized tools — `getAirNow`, `computeIndoor`, `getHouseholdRisk`, `getForecast`, `compareLocations`, `detectSmogTrap` — reads the computed results, and explains them in plain language. The AI never invents a number. Every claim is grounded in a tool call the user can see, displayed as chips in the chat UI.

This isn't a chatbot with a disclaimer. It's a computation engine with a conversational interface.

## Why These 13 AWS Services

Every service choice was deliberate.

**Amplify Gen 2** is the foundation — not Gen 3, because Gen 2's AppSync subscriptions give me real-time dashboard updates across devices, and its AI Kit has the tool-calling integration I need for grounded AI answers. Auth with Cognito gives me email sign-up plus guest access (judges shouldn't have to create an account). Data with DynamoDB and GraphQL handles 8 models — households, members, locations, readings, plans, alerts — with owner-scoped auth rules so families see only their own data.

**Amazon Bedrock** was chosen over rolling my own LLM integration because Amplify AI Kit's native tool-calling meant I could wire 6 engine functions to the model without building a custom orchestration layer. Bedrock Guardrails blocks health misinformation — the AI cannot recommend stopping medication or ignoring medical advice.

**EventBridge Scheduler + SNS** over a simple cron because per-member risk thresholds need evaluation: a child with asthma triggers an alert at a different AQI than a healthy adult. The Lambda polls saved locations hourly, evaluates each member's rules, and fires personalized email alerts only when they matter.

**Amazon Polly** over browser TTS because it supports 11 languages with natural voices — Hindi, Bengali, Tamil, Telugu, Marathi, Punjabi, English, Spanish, Portuguese, French, Mandarin. A grandmother in rural India who cannot read can tap one button and hear her daily plan spoken aloud. That's not a feature — that's access.

CloudWatch ties it all together with observability across every Lambda invocation and API call.

## Global by Default

Vayu works for any city on Earth. Air data comes from Open-Meteo's CAMS API — Copernicus satellite data plus ground stations, 190+ countries, free, no API key. When you search for a city, Vayu auto-detects the local AQI standard. Same engine, same UI, locally correct numbers.

## The Features That Change Behavior

The dashboard shows a gradient AQI gauge, six pollutant cards, cigarette equivalence ("breathing this air is like smoking 7.7 cigarettes a day"), and the best two-hour window to go outside.

But the feature I'm proudest of is the **what-if simulator**. Toggle windows open. Switch from biomass to LPG. Add a purifier. Watch indoor PM2.5 update live. This changes behavior because it shows families the levers they actually control.

The **family risk assessment** evaluates each member individually — a "Moderate" AQI that's fine for a healthy adult can be "Severe" for a child with asthma. Vayu makes that difference visible.

**Ask Vayu** shows its work. When it says "the best time for a walk is 6–8 AM, average PM2.5 of 45," you see it called `getForecast` and `getHouseholdRisk` to get there. Trust through transparency.

Guest mode loads a pre-configured Delhi household — two members, real AQI — so anyone experiences the full app without signing up.

## What I Learned

The "AI explains, code computes" pattern is transferable to any domain where accuracy matters more than fluency: finance, medicine, legal, environmental science. Amplify AI Kit's tool-calling made it practical without a custom orchestration layer, and showing the tool-call chips in the UI turned a trust problem into a trust advantage.

Building offline-first with a PWA service worker was non-negotiable. In the regions where air quality is worst, internet is often unreliable. The app shell loads from cache; only the live data needs a network call.

## Origin and Impact

Vayu builds on domain expertise from Saans, my earlier air quality prototype. The architecture, codebase, and every feature are new — built from scratch on AWS Amplify Gen 2 for this hackathon.

Air pollution kills 7 million people annually. The families hit hardest — in South Asia, Sub-Saharan Africa, Southeast Asia — often lack access to personalized health guidance in their own language. Vayu is free, runs on the AWS free tier, works offline, and speaks 11 languages.

It won't clean the air. But it can tell a mother: *your child's risk is severe right now — stay inside for two more hours, and switch your stove from kerosene to LPG to cut indoor PM2.5 by 60%.* That's not a number. That's a decision she can make.

The name *Vayu* comes from the Sanskrit word for wind — the element that connects every breath we take.
