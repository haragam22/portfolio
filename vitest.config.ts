import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts', 'src/**/*.test.ts'],
    environment: 'node',
    // A few tests are CPU-bound (a 10,000-URL fuzz, real typed ESLint runs): ~5 s on an idle
    // machine, longer while a film render runs. The timeout only catches hangs; it is not a speed check.
    testTimeout: 30_000,
  },
});
