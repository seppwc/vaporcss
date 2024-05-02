import { defineBuildConfig } from 'unbuild'

export default defineBuildConfig({
  entries: [
    'src/index',
  ],
  clean: true,
  declaration: true,
  externals: [
    "rollup"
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