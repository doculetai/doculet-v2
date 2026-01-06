/**
 * Vitest Configuration for Doculet
 *
 * Comprehensive test configuration supporting:
 * - Clean Architecture layers (domain, application, infrastructure, interface)
 * - DDD testing patterns (pure domain tests, mocked application tests)
 * - React component testing with happy-dom
 * - TypeScript with path aliases
 * - Coverage reporting with v8
 */

import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],

  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@/domain': path.resolve(__dirname, './src/domain'),
      '@/application': path.resolve(__dirname, './src/application'),
      '@/infrastructure': path.resolve(__dirname, './src/infrastructure'),
      '@/interface': path.resolve(__dirname, './src/interface'),
    },
  },

  test: {
    // Global test settings
    globals: true,

    // Setup files run before each test file
    setupFiles: ['./src/test/setup.ts'],

    // Environment for component tests (happy-dom is faster than jsdom)
    environment: 'happy-dom',

    // Include patterns - organized by Clean Architecture layers
    include: [
      // Domain layer - pure unit tests
      'src/domain/**/*.{test,spec}.{ts,tsx}',
      // Application layer - command/query handler tests
      'src/application/**/*.{test,spec}.{ts,tsx}',
      // Infrastructure layer - integration tests
      'src/infrastructure/**/*.{test,spec}.{ts,tsx}',
      // Interface layer - React component tests
      'src/interface/**/*.{test,spec}.{ts,tsx}',
      // Shared test utilities
      'src/lib/**/*.{test,spec}.{ts,tsx}',
      // API route tests
      'src/app/**/*.{test,spec}.{ts,tsx}',
    ],

    // Exclude patterns
    exclude: [
      'node_modules',
      'dist',
      '.next',
      'coverage',
      '**/*.d.ts',
      // Exclude E2E tests (handled by Playwright)
      'e2e/**',
      'tests/**',
      '**/*.e2e.{ts,tsx}',
    ],

    // Test timeout (ms)
    testTimeout: 10000,

    // Hook timeout (ms)
    hookTimeout: 10000,

    // Retry flaky tests
    retry: 0,

    // Reporter configuration
    reporters: ['verbose'],

    // Coverage configuration
    coverage: {
      provider: 'v8',
      enabled: false, // Enable with --coverage flag

      // Files to include in coverage
      include: [
        'src/domain/**/*.ts',
        'src/application/**/*.ts',
        'src/infrastructure/**/*.ts',
        'src/interface/**/*.{ts,tsx}',
        'src/lib/**/*.ts',
      ],

      // Files to exclude from coverage
      exclude: [
        // Test files
        '**/*.{test,spec}.{ts,tsx}',
        '**/test/**',
        '**/__tests__/**',
        '**/__mocks__/**',

        // Type definitions
        '**/*.d.ts',
        '**/types/**',

        // Index files (re-exports)
        '**/index.ts',

        // Generated files
        'src/lib/supabase/database.types.ts',

        // Configuration files
        '**/*.config.{ts,js}',
      ],

      // Coverage thresholds
      thresholds: {
        // Domain layer should have high coverage (business logic)
        'src/domain/**/*.ts': {
          statements: 80,
          branches: 75,
          functions: 80,
          lines: 80,
        },
        // Application layer (command/query handlers)
        'src/application/**/*.ts': {
          statements: 70,
          branches: 65,
          functions: 70,
          lines: 70,
        },
      },

      // Coverage reporter formats
      reporter: ['text', 'text-summary', 'html', 'lcov', 'json'],

      // Coverage output directory
      reportsDirectory: './coverage',

      // Clean coverage directory before running
      clean: true,
    },

    // TypeScript configuration
    typecheck: {
      enabled: false, // Run type checking separately with tsc
      include: ['src/**/*.{test,spec}.{ts,tsx}'],
    },

    // Parallel test execution configuration (Vitest 4 format)
    isolate: true,
    fileParallelism: true,

    // Workspace projects for different test types
    // Uncomment to enable separate configs per layer
    // projects: [
    //   {
    //     // Domain tests - pure unit tests, no mocking needed
    //     extends: true,
    //     test: {
    //       name: 'domain',
    //       include: ['src/domain/**/*.{test,spec}.ts'],
    //       environment: 'node',
    //     },
    //   },
    //   {
    //     // Application tests - mock repositories
    //     extends: true,
    //     test: {
    //       name: 'application',
    //       include: ['src/application/**/*.{test,spec}.ts'],
    //       environment: 'node',
    //     },
    //   },
    //   {
    //     // Infrastructure integration tests
    //     extends: true,
    //     test: {
    //       name: 'infrastructure',
    //       include: ['src/infrastructure/**/*.{test,spec}.ts'],
    //       environment: 'node',
    //       testTimeout: 30000,
    //     },
    //   },
    //   {
    //     // Interface/React component tests
    //     extends: true,
    //     test: {
    //       name: 'interface',
    //       include: ['src/interface/**/*.{test,spec}.{ts,tsx}'],
    //       environment: 'happy-dom',
    //     },
    //   },
    // ],

    // Mock configuration
    mockReset: true,
    clearMocks: true,
    restoreMocks: true,

    // Snapshot configuration
    snapshotFormat: {
      escapeString: true,
      printBasicPrototype: true,
    },

    // Dependency optimization
    deps: {
      optimizer: {
        web: {
          include: ['@tanstack/react-query'],
        },
      },
    },
  },
})
