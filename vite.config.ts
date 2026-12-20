import { defineConfig } from 'vitest/config';

// `base` must match the GitHub Pages path: https://<user>.github.io/fretboard-trainer/
export default defineConfig({
  base: '/fretboard-trainer/',
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
  },
});
