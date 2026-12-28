import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['app/**/*.test.{ts,tsx}', 'components/**/*.test.{ts,tsx}', 'lib/**/*.test.{ts,tsx}'],
    env: {
      // Construction-only values; nothing in the tests opens a connection.
      DATABASE_URL: 'postgres://x:x@localhost/x',
      BETTER_AUTH_SECRET: 'vitest-secret-vitest-secret-vitest',
    },
  },
})
