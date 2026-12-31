export interface MockAirReading {
  locationId: string;
  timestamp: string;
  pm25: number;
  pm10: number;
  o3: number;
  no2: number;
  so2: number;
  co: number;
  temperature: number;
  humidity: number;
  windSpeed: number;
  aqiUsEpa: number;
  aqiLocal: number;
  aqiStandard: string;
  dominantPollutant: string;
  source: string;
}

export interface MockLocation {
  id: string;
  label: string;
  city: string;
  country: string;
  countryCode: string;
  lat: number;
  lng: number;
  currentAqi: number;
}

export const MOCK_LOCATIONS: MockLocation[] = [
  {
    id: 'loc-home',
    label: 'Home',
    city: 'New Delhi',
    country: 'India',
    countryCode: 'IN',
    lat: 28.6139,
    lng: 77.209,
    currentAqi: 287,
  },
  {
    id: 'loc-office',
    label: 'Office',
    city: 'Gurugram',
    country: 'India',
    countryCode: 'IN',
    lat: 28.4595,
    lng: 77.0266,
    currentAqi: 265,
  },
  {
    id: 'loc-school',
    label: 'School',
    city: 'New Delhi',
    country: 'India',
    countryCode: 'IN',
    lat: 28.6304,
    lng: 77.2177,
    currentAqi: 302,
  },
];

function generateHourlyPm25(): { hour: number; pm25: number }[] {
  const base = [
    210, 195, 180, 170, 165, 175, 220, 260, 285, 270, 240, 200,
    175, 160, 148, 155, 170, 195, 230, 265, 280, 275, 255, 230,
  ];
  return base.map((v, i) => ({
    hour: i,
    pm25: v + Math.round((Math.random() - 0.5) * 20),
  }));
}

export const MOCK_HOURLY_DATA = generateHourlyPm25();

export const MOCK_CURRENT_READING: MockAirReading = {
  locationId: 'loc-home',
  timestamp: new Date().toISOString(),
  pm25: 212,
  pm10: 310,
  o3: 42,
  no2: 68,
  so2: 18,
  co: 1.4,
  temperature: 11,
  humidity: 82,
  windSpeed: 1.2,
  aqiUsEpa: 262,
  aqiLocal: 287,
  aqiStandard: 'INDIA_CPCB',
  dominantPollutant: 'PM2.5',
  source: 'OPEN_METEO',
};
