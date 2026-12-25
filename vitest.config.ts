import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    allowOnly: false,
    retry: 0,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
})
