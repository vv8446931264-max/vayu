import { defineFunction } from '@aws-amplify/backend';

export const fetchAir = defineFunction({
  name: 'fetchAir',
  entry: './handler.ts',
  timeoutSeconds: 30,
  memoryMB: 256,
});
