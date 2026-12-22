const config = {
    extends: ['@commitlint/config-conventional'],
    rules: {
        'type-enum': [
            2,
            'always',
            [
                'feat',
                'fix',
                'chore',
                'docs',
                'style',
                'refactor',
                'perf',
                'test',
                'revert',
                'build',
                'ci'
            ]
        ],
        'header-max-length': [2, 'always', 96]
    }
};

export default config;
