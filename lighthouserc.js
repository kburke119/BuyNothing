module.exports = {
  ci: {
    collect: {
      url: [process.env.SITE_URL || 'http://localhost:5000'],
      startServerCommand: 'npm run dev',
      startServerReadyPattern: 'serving on port',
      startServerReadyTimeout: 30000,
      settings: {
        preset: 'mobile',
        chromeFlags: '--no-sandbox --disable-dev-shm-usage'
      }
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.9 }],
        'categories:accessibility': ['error', { minScore: 0.9 }],
        'categories:best-practices': ['error', { minScore: 0.9 }],
        'categories:seo': ['error', { minScore: 0.9 }]
      }
    },
    upload: {
      target: 'temporary-public-storage'
    }
  }
};