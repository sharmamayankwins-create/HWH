// commitlint.config.js
module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'header-max-length': [2, 'always', 256],
    // You can customize rules here
    'type-enum': [
      2,
      'always',
      ['feat', 'fix', 'docs', 'style', 'refactor', 'test', 'chore','hotfix']
    ],
    'subject-case': [0, 'never', ['start-case', 'pascal-case', 'upper-case']],
  },
};
