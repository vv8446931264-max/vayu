import { defineFunction } from '@aws-amplify/backend';

export const sendAlert = defineFunction({
  name: 'sendAlert',
  entry: './handler.ts',
  timeoutSeconds: 30,
  memoryMB: 256,
  environment: {
    SNS_TOPIC_ARN: process.env.SNS_TOPIC_ARN ?? '',
  },
});
