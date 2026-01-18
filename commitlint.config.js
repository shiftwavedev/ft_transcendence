export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [
      2,
      'always',
      [
        'frontend',
        'backend',
        'shared-types',
        'config',
        'deps',
        'ci',
        'build',
        'main',
      ],
    ],
    'scope-empty': [1, 'never'],
  },
};
