import { defineFunction } from '@aws-amplify/backend';

export const textToSpeech = defineFunction({
  name: 'textToSpeech',
  entry: './handler.ts',
  timeoutSeconds: 30,
  memoryMB: 256,
});
