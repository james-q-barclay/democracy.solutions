import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve } from 'path';

export default defineConfig({
  plugins: [svelte({ hot: false })],
  test: {
    include: ['src/**/*.{test,spec}.{js,ts}'],
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/lib/test/setup.ts'],
    alias: {
      '$lib': resolve('./src/lib'),
      '$app/environment': resolve('./src/lib/test/mocks/environment.ts'),
      '$app/navigation': resolve('./src/lib/test/mocks/navigation.ts'),
      '$app/stores': resolve('./src/lib/test/mocks/stores.ts'),
      '$env/static/public': resolve('./src/lib/test/mocks/env.ts')
    }
  },
  resolve: {
    conditions: ['browser']
  }
});
