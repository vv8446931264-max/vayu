import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

const schema = a.schema({
  // ── AQI standard preference ──────────────────────────────────────────
  AqiStandard: a.enum(['US_EPA', 'INDIA_CPCB', 'EUROPE_EEA', 'CHINA_MEE', 'AUTO']),

  // ── Fuel / heating / commute enums ───────────────────────────────────
  CookingFuel: a.enum(['LPG', 'BIOMASS', 'KEROSENE', 'ELECTRIC', 'NONE']),
  HeatingFuel: a.enum(['GAS', 'ELECTRIC', 'WOOD', 'COAL', 'NONE']),
  CommuteMode: a.enum(['CAR', 'MOTORCYCLE', 'BUS', 'METRO', 'BICYCLE', 'WALK', 'NONE']),

  // ── Data-source & alert enums ────────────────────────────────────────
  DataSource: a.enum(['OPEN_METEO', 'OPENAQ', 'CACHED']),
  PlanSource: a.enum(['AI', 'FALLBACK']),
  AlertType: a.enum(['THRESHOLD', 'MEMBER_RISK', 'SMOG_TRAP', 'FORECAST_SPIKE']),
  Severity: a.enum(['WARNING', 'DANGER', 'EMERGENCY']),
  AlertChannel: a.enum(['EMAIL', 'PUSH', 'SMS']),
  ModerationStatus: a.enum(['PENDING', 'APPROVED', 'REJECTED']),

  // ── Household ────────────────────────────────────────────────────────
  // A family unit. Owner creates it; authenticated members can read.
  // Holds notification preferences, timezone, language and AQI standard.
  Household: a
    .model({
      name: a.string().required(),
      quietHoursStart: a.string(),
      quietHoursEnd: a.string(),
      timezone: a.string(),
      preferredAqiStandard: a.ref('AqiStandard'),
      preferredLanguage: a.string(),
      members: a.hasMany('Member', 'householdId'),
      locations: a.hasMany('Location', 'householdId'),
      plans: a.hasMany('Plan', 'householdId'),
      alerts: a.hasMany('Alert', 'householdId'),
      reports: a.hasMany('Report', 'householdId'),
    })
    .authorization((allow) => [
      allow.owner(),
      allow.authenticated().to(['read']),
      allow.guest().to(['read']),
    ]),

  // ── Member ───────────────────────────────────────────────────────────
  // A person in the household. Health conditions drive per-member risk
  // scoring. Conditions stored as JSON string (e.g. '["ASTHMA","CHILD"]')
  // because Amplify enums are single-valued.
  Member: a
    .model({
      householdId: a.id().required(),
      household: a.belongsTo('Household', 'householdId'),
      name: a.string().required(),
      age: a.integer(),
      conditions: a.string(),
    })
    .authorization((allow) => [
      allow.owner(),
      allow.authenticated().to(['read']),
      allow.guest().to(['read']),
    ]),

  // ── Location ─────────────────────────────────────────────────────────
  // A place the household cares about (home, office, school).
  // Indoor-model parameters (room size, purifier, fuel) live here so the
  // what-if slider can re-compute without a round-trip.
  Location: a
    .model({
      householdId: a.id().required(),
      household: a.belongsTo('Household', 'householdId'),
      label: a.string().required(),
      lat: a.float().required(),
      lng: a.float().required(),
      city: a.string(),
      country: a.string(),
      countryCode: a.string(),
      isHome: a.boolean(),
      roomSizeSqm: a.float(),
      ceilingHeightM: a.float(),
      purifierCadr: a.float(),
      cookingFuel: a.ref('CookingFuel'),
      heatingFuel: a.ref('HeatingFuel'),
      commuteMode: a.ref('CommuteMode'),
      commuteDurationMin: a.integer(),
      commuteStartTime: a.string(),
      airReadings: a.hasMany('AirReading', 'locationId'),
    })
    .authorization((allow) => [
      allow.owner(),
      allow.authenticated().to(['read']),
      allow.guest().to(['read']),
    ]),

  // ── AirReading ───────────────────────────────────────────────────────
  // One snapshot of air quality for a location. Written by the hourly
  // pollLocations Lambda (via API key) and cached for 10 min.
  // Clients subscribe to onCreate filtered by locationId for live updates.
  AirReading: a
    .model({
      locationId: a.id().required(),
      location: a.belongsTo('Location', 'locationId'),
      timestamp: a.datetime().required(),
      pm25: a.float(),
      pm10: a.float(),
      o3: a.float(),
      no2: a.float(),
      so2: a.float(),
      co: a.float(),
      temperature: a.float(),
      humidity: a.float(),
      windSpeed: a.float(),
      aqiUsEpa: a.integer(),
      aqiLocal: a.integer(),
      aqiStandard: a.string(),
      dominantPollutant: a.string(),
      source: a.ref('DataSource'),
    })
    .secondaryIndexes((index) => [
      index('locationId').sortKeys(['timestamp']).name('byLocationTimestamp'),
    ])
    .authorization((allow) => [
      allow.authenticated().to(['read']),
      allow.guest().to(['read']),
      allow.publicApiKey().to(['create', 'update', 'delete']),
    ]),

  // ── Plan ──────────────────────────────────────────────────────────────
  // AI-generated (or rule-based fallback) daily plan for the household.
  // memberPlans is a JSON string: [{ memberId, hours: [{ hour, activity, reason }] }]
  // source tracks whether Bedrock or the deterministic fallback produced it.
  Plan: a
    .model({
      householdId: a.id().required(),
      household: a.belongsTo('Household', 'householdId'),
      date: a.string().required(),
      memberPlans: a.string(),
      bestWindowStart: a.integer(),
      bestWindowEnd: a.integer(),
      bestWindowPm25: a.float(),
      dayAvgPm25: a.float(),
      source: a.ref('PlanSource'),
      model: a.string(),
      latencyMs: a.integer(),
    })
    .authorization((allow) => [
      allow.owner(),
      allow.authenticated().to(['read']),
      allow.guest().to(['read']),
      allow.publicApiKey().to(['create', 'update']),
    ]),

  // ── Alert ─────────────────────────────────────────────────────────────
  // Proactive notification triggered by the hourly poll Lambda when air
  // quality crosses a threshold or member-specific risk rule fires.
  Alert: a
    .model({
      householdId: a.id().required(),
      household: a.belongsTo('Household', 'householdId'),
      locationId: a.id().required(),
      timestamp: a.datetime(),
      type: a.ref('AlertType'),
      severity: a.ref('Severity'),
      message: a.string(),
      delivered: a.boolean(),
      channel: a.ref('AlertChannel'),
      acknowledgedAt: a.datetime(),
    })
    .authorization((allow) => [
      allow.owner().to(['read', 'update']),
      allow.authenticated().to(['read']),
      allow.guest().to(['read']),
      allow.publicApiKey().to(['create', 'update']),
    ]),

  // ── Report ────────────────────────────────────────────────────────────
  // Weekly digest stored in S3. renderReport Lambda generates HTML and
  // emails a presigned link via SES.
  Report: a
    .model({
      householdId: a.id().required(),
      household: a.belongsTo('Household', 'householdId'),
      weekStart: a.string(),
      weekEnd: a.string(),
      s3Key: a.string(),
      sentAt: a.datetime(),
    })
    .authorization((allow) => [
      allow.owner().to(['read']),
      allow.publicApiKey().to(['create']),
    ]),

  // ── CommunityReport (stretch) ─────────────────────────────────────────
  // User-submitted pollution sightings with optional photo.
  // Rekognition moderates; Location Service maps approved reports.
  CommunityReport: a
    .model({
      locationId: a.id(),
      reporterId: a.string(),
      lat: a.float(),
      lng: a.float(),
      description: a.string(),
      photoS3Key: a.string(),
      moderationStatus: a.ref('ModerationStatus'),
      createdAt: a.datetime(),
    })
    .authorization((allow) => [
      allow.owner().to(['create', 'read', 'update']),
      allow.authenticated().to(['read']),
      allow.guest().to(['read']),
      allow.publicApiKey().to(['update']),
    ]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'userPool',
    apiKeyAuthorizationMode: { expiresInDays: 365 },
  },
});
