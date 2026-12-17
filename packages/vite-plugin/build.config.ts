import { defineBuildConfig } from 'unbuild'

export default defineBuildConfig({
  entries: [
    'src/index',
  ],
  clean: true,
  declaration: true,
  externals: [
    'vite',
    'unplugin',
    '@vaporcss/babel-plugin',
    '@babel/core',
    "@babel/types"
  ],
  rollup: {
    emitCJS: true,
    inlineDependencies: true,
  },
})