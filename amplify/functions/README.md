# Amplify Functions

Lambda functions for Vayu. Each function is owned by a specific agent:

- `fetchAir/` — fetchair-agent (Open-Meteo integration + DDB cache)
- `pollLocations/` — alerts-agent (EventBridge hourly cron)
- `sendAlert/` — alerts-agent (SNS email dispatch)
- `renderReport/` — digest-agent (weekly report generation)
