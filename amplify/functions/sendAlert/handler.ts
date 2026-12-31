import type { Handler } from 'aws-lambda';
import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';

interface AlertInput {
  householdId: string;
  locationId: string;
  type: string;
  severity: string;
  message: string;
  channel: string;
}

const sns = new SNSClient({});
const TOPIC_ARN = process.env.SNS_TOPIC_ARN ?? '';

export const handler: Handler<AlertInput, { success: boolean }> = async (event) => {
  console.log('sendAlert:', JSON.stringify(event));

  const { severity, message, type, householdId } = event;

  const subject = `Vayu ${severity} Alert`;
  const body = [
    `⚠️ ${severity} — ${type}`,
    '',
    message,
    '',
    '—',
    'Vayu — Your Family Air Quality Guardian',
    `Household: ${householdId}`,
  ].join('\n');

  if (!TOPIC_ARN) {
    console.warn('No SNS_TOPIC_ARN configured, skipping delivery');
    return { success: false };
  }

  try {
    await sns.send(
      new PublishCommand({
        TopicArn: TOPIC_ARN,
        Subject: subject.slice(0, 100),
        Message: body,
        MessageAttributes: {
          severity: { DataType: 'String', StringValue: severity },
          alertType: { DataType: 'String', StringValue: type },
        },
      }),
    );
    console.log('Alert published to SNS');
    return { success: true };
  } catch (err) {
    console.error('SNS publish failed:', err);
    return { success: false };
  }
};
