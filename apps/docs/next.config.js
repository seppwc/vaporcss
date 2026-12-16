const isGitHubPages = process.env.GITHUB_ACTIONS === 'true'
const basePath = isGitHubPages ? '/vaporcss' : ''

const withNextra = require('nextra')({
  theme: 'nextra-theme-docs',
  themeConfig: './theme.config.tsx',
})

module.exports = withNextra({
  output: 'export',
  swcMinify: false,
  images: {
    unoptimized: true,
  },
  basePath,
  assetPrefix: basePath,
})
