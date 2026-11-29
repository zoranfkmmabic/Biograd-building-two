import { defineConfig } from 'vitest/config';

// Testovi izgrađene stranice: pokrenuti nakon `npm run build`.
export default defineConfig({
  test: {
    include: ['tests/site/**/*.test.ts'],
    environment: 'node',
  },
});
