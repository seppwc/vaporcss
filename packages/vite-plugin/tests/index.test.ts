// import { describe, it, expect } from 'vitest'
// import {rollup} from 'rollup'
// import path from 'node:path'
// import VaporCSSPlugin from '../src/index'

// async function runVaporCSS(file?: string, options: any = {}) {

//     file = file ?? 'fixtures/index.js'

//     // Configure a rollup bundle
//     const bundle = await rollup({
//       input: path.resolve(__dirname, file),
//       plugins: [
//         VaporCSSPlugin(),
//       ],
//     });

//     const { output } = await bundle.generate({
//       file: path.resolve(__dirname, 'builds/bundle.js'),
//     });

//     let css, js;

//     for (const chunkOrAsset of output) {
//       if (chunkOrAsset.fileName === 'vapor.css') {
//         css = (chunkOrAsset as any).source;
//       } else if (chunkOrAsset.fileName === 'bundle.js') {
//         js = (chunkOrAsset as any).code;
//       }
//     }

//     return { css, js };
//   }



//   describe('rollup-plugin', () => {

//     it('should transform the vaporcss', async()=>{
//         const { css, js } = await runVaporCSS();

//         expect(css).toMatchInlineSnapshot(`
//         ".vpr-629cc13{background:red;}
//         .vpr-100c70e3{color:white;}
//         .vpr-2a9e0b7{background:indigo;}"
//         `)


//         expect(js).toMatchInlineSnapshot(`
//         "const styles = {
//           container: "container vpr-629cc13 vpr-100c70e3",
//           button: "button vpr-2a9e0b7 vpr-100c70e3"
//         };

//         export { styles as default };
//         "
//         `)
//     })


//     it('should transform the vaporcss of multiple files and share css definitions', async()=>{
//       const { css, js } = await runVaporCSS("fixtures/multiple-calls.js");

//       expect(css).toMatchInlineSnapshot(`
//       ".vpr-629cc13{background:red;}
//       .vpr-100c70e3{color:white;}
//       .vpr-2a9e0b7{background:indigo;}
//       .vpr-a2a26b3{background:blue;}
//       .vpr-c3a1782{color:red;}"
//       `)


//       expect(js).toMatchInlineSnapshot(`
//       "const styles = {
//         container: "container vpr-629cc13 vpr-100c70e3",
//         button: "button vpr-2a9e0b7 vpr-100c70e3"
//       };
//       const styles2 = {
//         container: "container vpr-a2a26b3 vpr-c3a1782",
//         button: "button vpr-2a9e0b7 vpr-100c70e3"
//       };

//       export { styles, styles2 };
//       "
//       `)
//   })

//   })