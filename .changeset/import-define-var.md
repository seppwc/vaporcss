---
"@vaporcss/plugin": patch
---

Allow `defineVar` variables to be imported from another file, as a value and as a `[variable]` key. The file that defines them now keeps their exports.

Imports of constants and variables from TypeScript files also work in projects that cannot resolve `@babel/plugin-syntax-typescript` themselves, such as pnpm projects.
