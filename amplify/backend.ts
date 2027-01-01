import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { storage } from './storage/resource';
import { fetchAir } from './functions/fetchAir/resource';
import { pollLocations } from './functions/pollLocations/resource';
import { sendAlert } from './functions/sendAlert/resource';
import { textToSpeech } from './functions/textToSpeech/resource';

const backend = defineBackend({
  auth,
  data,
  storage,
  fetchAir,
  pollLocations,
  sendAlert,
  textToSpeech,
});
