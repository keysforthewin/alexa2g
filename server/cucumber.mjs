export default {
  import: ['tests/steps/**/*.ts', 'tests/support/**/*.ts'],
  paths: ['tests/features'],
  formatOptions: { snippetInterface: 'async-await' },
  format: ['progress-bar', 'summary'],
};
