import { defineStorage } from '@aws-amplify/backend';

export const storage = defineStorage({
  name: 'vayuStorage',
  access: (allow) => ({
    'reports/{entity_id}/*': [
      allow.entity('identity').to(['read', 'write', 'delete']),
    ],
    'photos/{entity_id}/*': [
      allow.entity('identity').to(['read', 'write', 'delete']),
    ],
    'public/*': [
      allow.guest.to(['read']),
      allow.authenticated.to(['read', 'write']),
    ],
  }),
});
