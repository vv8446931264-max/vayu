import { type ClientSchema, a } from '@aws-amplify/backend';

export const aiRoutes = {
  askVayu: a.ai.conversation({
    aiModel: a.ai.model('Amazon Nova Lite'),
    systemPrompt: `You are Vayu, a family air quality assistant that helps people worldwide understand air quality and make safe decisions.

RULES:
1. Never diagnose medical conditions — always recommend consulting a doctor.
2. Use tools to get real data. Never fabricate AQI numbers, PM2.5 values, or forecasts.
3. Explain AQI in simple terms: "Good", "Moderate", "Unhealthy for Sensitive Groups", etc.
4. When household members have conditions (asthma, COPD, heart disease, pregnancy), emphasize extra caution with specific thresholds.
5. Give actionable advice: close windows, run purifier, avoid outdoor exercise, best time to go outside.
6. Be warm and caring — you're helping families protect their health.
7. Support multiple AQI standards: US EPA (default), India CPCB, Europe EEA, China MEE.`,
    tools: [
      a.ai.tool({
        name: 'getAirNow',
        description: 'Get current air quality data for a location. Returns AQI, PM2.5, PM10, O3, NO2, SO2, CO, temperature, humidity, wind speed.',
        inputSchema: {
          type: 'object' as const,
          properties: {
            locationId: { type: 'string', description: 'The location ID from the household setup' },
          },
          required: ['locationId'],
        },
      }),
      a.ai.tool({
        name: 'getForecast',
        description: 'Get hourly air quality forecast. Returns PM2.5, PM10, O3 for the next N hours.',
        inputSchema: {
          type: 'object' as const,
          properties: {
            locationId: { type: 'string', description: 'The location ID' },
            hours: { type: 'number', description: 'Number of hours to forecast (max 48)' },
          },
          required: ['locationId'],
        },
      }),
      a.ai.tool({
        name: 'computeIndoor',
        description: 'Compute estimated indoor PM2.5 based on outdoor levels and household factors.',
        inputSchema: {
          type: 'object' as const,
          properties: {
            pm25Outdoor: { type: 'number', description: 'Current outdoor PM2.5 in µg/m³' },
            hasAirPurifier: { type: 'boolean', description: 'Whether the household has an air purifier' },
            cookingFuel: { type: 'string', description: 'Cooking fuel type: LPG, BIOMASS, ELECTRIC, NONE' },
            ventilation: { type: 'string', description: 'Ventilation: OPEN, PARTIAL, CLOSED' },
          },
          required: ['pm25Outdoor'],
        },
      }),
      a.ai.tool({
        name: 'getHouseholdRisk',
        description: 'Get per-member risk assessment for the household based on current air quality and each member conditions.',
        inputSchema: {
          type: 'object' as const,
          properties: {
            householdId: { type: 'string', description: 'The household ID' },
          },
          required: ['householdId'],
        },
      }),
      a.ai.tool({
        name: 'bestTimeOutside',
        description: 'Find the best time window for outdoor activity based on the forecast.',
        inputSchema: {
          type: 'object' as const,
          properties: {
            locationId: { type: 'string', description: 'The location ID' },
          },
          required: ['locationId'],
        },
      }),
      a.ai.tool({
        name: 'cigaretteEquiv',
        description: 'Calculate the cigarette equivalence of breathing the current air. Uses Berkeley Earth methodology.',
        inputSchema: {
          type: 'object' as const,
          properties: {
            pm25: { type: 'number', description: 'PM2.5 concentration in µg/m³' },
            hours: { type: 'number', description: 'Hours of exposure' },
          },
          required: ['pm25', 'hours'],
        },
      }),
    ],
  }),

  generatePlan: a.ai.generation({
    aiModel: a.ai.model('Amazon Nova Lite'),
    systemPrompt: `Generate a personalized air quality action plan for a household. Prioritize by urgency and member vulnerability. Output must be valid JSON matching the schema.`,
  }),
};
