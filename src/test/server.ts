import { setupServer } from 'msw/node';

import { handlers } from './handlers';

// One MSW server for every test file; `setup.ts` starts and stops it.
export const server = setupServer(...handlers);
