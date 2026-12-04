import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'node_modules'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: [
      'src/components/**/*.{ts,tsx}',
      'src/app/**/*.{ts,tsx}',
      'src/routes/**/*.{ts,tsx}',
      'src/features/*/components/**/*.{ts,tsx}',
      'src/features/*/hooks/**/*.{ts,tsx}',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/db/seeds', '**/db/seeds/*', '@/db/seeds', '@/db/seeds/*'],
              message:
                'Components and hooks must never import from src/db/seeds/. Use typed services instead.',
            },
            {
              group: ['@phosphor-icons/react', '@phosphor-icons/react/*'],
              message:
                'Import icons from @/components/ui/icons so only the used glyphs are bundled and weight choices stay consistent.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/components/ui/icons.ts'],
    rules: {
      'no-restricted-imports': 'off',
    },
  },
);
