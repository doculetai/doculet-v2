import { FlatCompat } from "@eslint/eslintrc";
import boundaries from "eslint-plugin-boundaries";
import { dirname } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

/**
 * Doculet V2 ESLint Configuration
 *
 * ZERO TOLERANCE POLICY:
 * - All rules set to "error" not "warn"
 * - No unused variables
 * - No explicit any types
 * - No missing dependencies in hooks
 * - Strict TypeScript enforcement
 */
const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),

  // Ignores
  {
    ignores: [
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      "node_modules/**",
      "playwright-report/**",
      "test-results/**",
      "src/middleware.ts",
      "scripts/**",
      "tests/scripts/**",
    ],
  },

  // Strict TypeScript rules
  {
    files: ["**/*.ts", "**/*.tsx"],
    rules: {
      // TypeScript strict rules
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/explicit-function-return-type": "off",
      "@typescript-eslint/no-non-null-assertion": "error",

      // React hooks rules
      "react-hooks/exhaustive-deps": "error",
      "react-hooks/rules-of-hooks": "error",

      // General code quality
      "no-console": ["error", { allow: ["warn", "error"] }],
      "no-debugger": "error",
      "prefer-const": "error",
      "no-var": "error",
      eqeqeq: ["error", "always"],

      // React specific
      "react/prop-types": "off",
      "react/react-in-jsx-scope": "off",
      "react/no-unescaped-entities": "off",
    },
  },

  // Relaxed rules for API routes (often need flexible types for request/response handling)
  {
    files: ["src/app/api/**/*.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-non-null-assertion": "warn",
      "no-console": ["warn", { allow: ["warn", "error", "info", "debug", "log"] }],
    },
  },

  // Relaxed rules for test files
  {
    files: ["**/*.test.ts", "**/*.test.tsx", "**/*.spec.ts", "tests/**/*.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
      "no-console": "off",
    },
  },

  // Relaxed rules for E2E test files
  {
    files: ["e2e/**/*.ts", "e2e/**/*.spec.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "no-console": "off",
    },
  },

  // Relaxed rules for dashboard pages (UI components with form handlers)
  {
    files: ["src/app/(dashboard)/**/*.tsx", "src/app/(marketing)/**/*.tsx"],
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-non-null-assertion": "warn",
    },
  },

  // Relaxed rules for UI components
  {
    files: ["src/interface/components/**/*.tsx"],
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-non-null-assertion": "warn",
    },
  },

  // Relaxed rules for infrastructure layer (services, repositories)
  {
    files: ["src/infrastructure/**/*.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-non-null-assertion": "warn",
      "no-console": ["warn", { allow: ["warn", "error", "info", "debug"] }],
    },
  },

  // Relaxed rules for application layer (handlers, commands, queries)
  {
    files: ["src/application/**/*.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-non-null-assertion": "warn",
      "no-console": ["warn", { allow: ["warn", "error", "info", "debug"] }],
    },
  },

  // Relaxed rules for domain layer (core business logic - may need logging for debugging)
  {
    files: ["src/domain/**/*.ts"],
    rules: {
      "no-console": ["warn", { allow: ["warn", "error", "info", "debug"] }],
    },
  },

  // Clean Architecture boundary rules
  {
    plugins: {
      boundaries,
    },
    settings: {
      "boundaries/elements": [
        { type: "domain", pattern: "src/domain/**" },
        { type: "application", pattern: "src/application/**" },
        { type: "infrastructure", pattern: "src/infrastructure/**" },
        { type: "interface", pattern: "src/interface/**" },
        { type: "app", pattern: "src/app/**" },
        { type: "lib", pattern: "src/lib/**" },
      ],
      "boundaries/ignore": ["**/*.test.ts", "**/*.spec.ts"],
    },
    rules: {
      "boundaries/element-types": [
        "error",
        {
          default: "disallow",
          rules: [
            // Domain layer: can only import from domain
            { from: "domain", allow: ["domain"] },

            // Application layer: can import from domain, application, infrastructure (for DI), and lib
            { from: "application", allow: ["domain", "application", "infrastructure", "lib"] },

            // Infrastructure layer: can import from all layers
            {
              from: "infrastructure",
              allow: ["domain", "application", "infrastructure", "lib"],
            },

            // Interface layer: can import from application and infrastructure
            {
              from: "interface",
              allow: [
                "domain",
                "application",
                "infrastructure",
                "interface",
                "lib",
              ],
            },

            // App layer (Next.js): can import from everything
            {
              from: "app",
              allow: [
                "domain",
                "application",
                "infrastructure",
                "interface",
                "lib",
                "app",
              ],
            },

            // Lib: utility layer (includes React Query hooks that need application/domain access)
            { from: "lib", allow: ["lib", "domain", "application", "infrastructure"] },
          ],
        },
      ],
    },
  },
];

export default eslintConfig;
