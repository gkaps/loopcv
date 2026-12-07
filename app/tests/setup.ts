import { config } from 'dotenv';
import { beforeEach, vi } from 'vitest';
config({ path: '.env.test' });
beforeEach(() => {
  vi.clearAllMocks();
});