import { defineBuildConfig } from 'unbuild'

export default defineBuildConfig({
  entries: [
    'src/index',
  ],
  clean: true,
  declaration: true,
  externals: [
    'vite',
    '@vaporcss/babel-plugin',
    '@babel/core',
    "@babel/types"
  ],
  rollup: {
    emitCJS: true,
  },
})