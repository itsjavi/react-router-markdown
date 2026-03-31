import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [],
  test: {
    projects: [
      {
        test: {
          name: 'node',
          include: ['src/**/*.test.ts'],
          root: './',
          environment: 'node',
        },
      },
    ],
  },
})
