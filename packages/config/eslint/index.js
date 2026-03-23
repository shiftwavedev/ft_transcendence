import js from '@eslint/js';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import prettierConfig from 'eslint-config-prettier';
import jsxA11y from 'eslint-plugin-jsx-a11y';

export default [
  // Base config
  js.configs.recommended,

  // Global ignores
  {
    ignores: [
      // Dependencies
      '**/node_modules/**',
      '**/.pnpm-store/**',
      '**/pnpm-lock.yaml',

      // Build / output
      '**/dist/**',
      '**/build/**',
      '**/.next/**',
      '**/coverage/**',
      '**/*.min.js',
      '**/*.bundle.js',

      // DevContainer
      '**/.devcontainer/**',

      // Editor / OS
      '**/.vscode/**',
      '**/.husky/**',
      '**/.DS_Store',

      // Environment
      '**/.env',
      '**/.env.*',

      // Local data
      '**/.data/**',

      // Git
      '**/.git/**',
      '**/.github/**',
    ],
  },

  // TypeScript configuration
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    languageOptions: {
      parser: tsParser,
      ecmaVersion: 2022,
      sourceType: 'module',
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
    },
    rules: {
      ...tsPlugin.configs.recommended.rules,

      // General preferences
      'no-console': ['warn', { allow: ['warn', 'error', 'info', 'log'] }],
      'no-undef': 'off',

      // TypeScript specific
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/consistent-type-imports': 'warn',
    },
  },

  // Accessibility rules (TSX files only)
  {
    files: ['**/*.tsx'],
    plugins: { 'jsx-a11y': jsxA11y },
    rules: {
      ...jsxA11y.configs.recommended.rules,
      // In warn during Phase B — switch to error once all fixes are done
      'jsx-a11y/click-events-have-key-events': 'warn',
      'jsx-a11y/interactive-supports-focus': 'warn',
    },
  },

  // Test files
  {
    files: ['**/*.test.*', '**/*.spec.*'],
    languageOptions: {
      globals: {
        describe: 'readonly',
        it: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
        vitest: 'readonly',
      },
    },
    rules: {
      'no-unused-expressions': 'off',
    },
  },

  prettierConfig,
];
