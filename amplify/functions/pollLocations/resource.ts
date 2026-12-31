import { defineFunction } from '@aws-amplify/backend';

export const pollLocations = defineFunction({
  name: 'pollLocations',
  entry: './handler.ts',
  timeoutSeconds: 300,
  memoryMB: 512,
  schedule: 'every 1h',
});
