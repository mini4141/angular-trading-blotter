import nx from '@nx/eslint-plugin';

export default [
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  {
    ignores: ['**/dist', '**/.local', '**/storybook-static', '**/playwright-report', '**/test-results'],
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: ['^.*/eslint(\\.base)?\\.config\\.[cm]?js$', '^.*/tools/mf/with-federation$'],
          depConstraints: [
            { sourceTag: 'type:models', onlyDependOnLibsWithTags: ['type:models'] },
            { sourceTag: 'type:ui', onlyDependOnLibsWithTags: ['type:models'] },
            { sourceTag: 'type:data-access', onlyDependOnLibsWithTags: ['type:models', 'type:data-access'] },
            { sourceTag: 'type:app', onlyDependOnLibsWithTags: ['type:models', 'type:ui', 'type:data-access'] },
            { sourceTag: 'scope:server', onlyDependOnLibsWithTags: ['scope:server', 'scope:shared'] },
            { sourceTag: 'scope:web', onlyDependOnLibsWithTags: ['scope:web', 'scope:shared'] },
          ],
        },
      ],
    },
  },
  {
    files: [
      '**/*.ts',
      '**/*.tsx',
      '**/*.cts',
      '**/*.mts',
      '**/*.js',
      '**/*.jsx',
      '**/*.cjs',
      '**/*.mjs',
    ],
    rules: {},
  },
  {
    // Components own their subscriptions: takeUntilDestroyed in the chain, or use the async pipe / toSignal / rxMethod.
    files: ['**/*.component.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name='subscribe']:not(:has(CallExpression[callee.name='takeUntilDestroyed']))",
          message: 'Bare subscribe() in a component: pipe(takeUntilDestroyed(...)) or use the async pipe, toSignal or rxMethod.',
        },
      ],
    },
  },
];
