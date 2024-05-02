import { defineBuildConfig } from 'unbuild'

export default defineBuildConfig({
  entries: [
    'src/index',
  ],
  clean: true,
  declaration: true,
  externals: [
    '@babel/core',
    '@babel/helper-plugin-utils',
    '@babel/types'
  ],
  rollup: {
    emitCJS: true,
    esbuild: {
        minify: true,
        target: 'es2015',
    },
    dts: {
    }
  },
})