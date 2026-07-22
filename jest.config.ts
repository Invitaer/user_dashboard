import type { Config } from 'jest'
// Explicit `.js`: Jest 30 loads a TS config through native ESM import, which
// resolves the specifier as a file path and does not consult next's export
// map — bare 'next/jest' fails with ERR_MODULE_NOT_FOUND.
import nextJest from 'next/jest.js'

const createJestConfig = nextJest({ dir: './' })

const config: Config = {
  testEnvironment: 'jest-environment-jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
  testMatch: ['**/__tests__/**/*.test.{ts,tsx}'],
}

export default createJestConfig(config)
