import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";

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
  ...nextVitals,
  ...nextTs,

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
      "@typescript-eslint/explicit-function-return-type": "off", // Let TypeScript infer
      "@typescript-eslint/no-non-null-assertion": "error",
      // Note: prefer-nullish-coalescing and prefer-optional-chain require type-checking
      // which significantly slows down linting. Using TypeScript strict mode instead.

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
      "react/prop-types": "off", // Using TypeScript
      "react/react-in-jsx-scope": "off", // Next.js handles this
      "react/no-unescaped-entities": "off", // Allow quotes in text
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

            // Application layer: can import from domain and application
            { from: "application", allow: ["domain", "application"] },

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

            // Lib: utility layer
            { from: "lib", allow: ["lib"] },
          ],
        },
      ],
    },
  },
];

export default eslintConfig;
