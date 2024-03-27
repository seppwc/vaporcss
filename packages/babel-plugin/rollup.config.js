import { defineConfig } from 'rollup';
import flatDts from 'rollup-plugin-flat-dts';
import ts from 'rollup-plugin-typescript2';
import copy from 'rollup-plugin-copy'
import { createRequire } from 'node:module';

const req = createRequire(import.meta.url);
const pkg = req('./package.json');

const externals = new Set([
  ...Object.keys(pkg?.peerDependencies ?? []),
  ...Object.keys(pkg.dependencies),
]);

export default defineConfig({
  input: 'src/index.ts',
  plugins:[ts(),],
  external(id) {
    return  externals.has(id);
  },
  output: [
    {
      format: 'cjs',
      file: 'dist/index.cjs',
      plugins:[flatDts()]
    },
    {
      format: 'esm',
      file: 'dist/index.js',
      plugins:[flatDts()]
    }
  ]
})