import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    globals: true, // lets you use describe/it/expect without importing them
    environment: 'node',
    setupFiles: ['./tests/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['src/*.ts','src/**/*.ts'],
      exclude: [
        'src/**/*.d.ts'
      ],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 75,
        statements: 80,
      },
    },
    testTimeout: 10_000,
  },
});