import path from 'node:path';
import { fileURLToPath } from 'node:url';
import js from '@eslint/js';
import { FlatCompat } from '@eslint/eslintrc';
import prettierPlugin from 'eslint-plugin-prettier';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const compat = new FlatCompat({
  baseDirectory: __dirname,
  recommendedConfig: js.configs.recommended,
});

export default [
  {
    ignores: [
      'node_modules/**',
      'lib/**',
      'example/node_modules/**',
      'example/.expo/**',
      'example/ios/**',
      'example/android/**',
      'eslint.config.mjs',
    ],
  },
  ...compat.extends('@react-native', 'prettier'),
  {
    plugins: {
      prettier: prettierPlugin,
    },
    rules: {
      // Flow is not used in this repo and eslint-plugin-ft-flow is not
      // compatible with ESLint 9's rule context API.
      'ft-flow/define-flow-type': 'off',
      'ft-flow/use-flow-type': 'off',
      'prettier/prettier': [
        'error',
        {
          quoteProps: 'consistent',
          singleQuote: true,
          tabWidth: 2,
          trailingComma: 'es5',
          useTabs: false,
        },
      ],
    },
  },
];
