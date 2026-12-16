const isGitHubPages = process.env.GITHUB_ACTIONS === 'true'
const basePath = isGitHubPages ? '/vaporcss' : ''

const withNextra = require('nextra')({
  theme: 'nextra-theme-docs',
  themeConfig: './theme.config.tsx',
})

module.exports = withNextra({
  output: 'export',
  images: {
    unoptimized: true,
  },
  basePath,
  assetPrefix: basePath,
  webpack(config, { dev }) {
    if (dev) {
      config.watchOptions = {
        ...config.watchOptions,
        ignored: ['**/node_modules/**', '**/.git/**', '**/.next/**', '**/out/**'],
      }
    }
    const existingNoParse = config.module.noParse
    const prettierNoParse = /prettier[\\/](standalone|plugins)/
    config.module.noParse = existingNoParse
      ? Array.isArray(existingNoParse)
        ? [...existingNoParse, prettierNoParse]
        : [existingNoParse, prettierNoParse]
      : prettierNoParse
    return config
  },
})
