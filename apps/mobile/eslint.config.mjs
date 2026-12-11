// Flat config. Deliberately narrow: correctness rules that catch real bugs,
// not stylistic ones Prettier already owns.
import expoConfig from 'eslint-config-expo/flat.js';

export default [
  ...expoConfig,
  {
    ignores: ['dist/**', '.expo/**', 'node_modules/**', 'scripts/**'],
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      // A stray import or an unhandled promise is a bug; a shadowed name is a typo.
      'no-unused-vars': 'off', // handled by the TypeScript compiler (noUnusedLocals)
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      '@typescript-eslint/no-explicit-any': 'error',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
];
