# Changelog

## v0.2.1 (2026-12-16)

### Features

- feat(core): wrap defineGlobalStyles in @layer global and fix playground :root scoping (`0aa8e15`)
- feat(docs): add TypeScript autocomplete and Prettier formatting to playground (`6a3a249`)
- feat(docs): add live interactive playground (`c9fe099`)

### Bug Fixes

- fix(docs): configure webpack noParse for Prettier standalone bundles (`a03c720`)
- fix(docs): disable swcMinify to prevent corrupting Prettier bundle (`44c067b`)
- fix(docs): support computed property keys and defineVar overrides in playground (`a305eb2`)

### Documentation

- docs: add community health files and GitHub templates (`835a2b1`)
- docs: document CSS dead-code elimination (`0ebb00b`)
- docs: configure static export and GitHub Pages deployment (`26f663e`)
- docs: mark v0.2.0 features as released (`279e4b4`)

### Maintenance

- style(docs): soften light mode surface colors across docs and sidebars (`c73eb46`)
- ci(docs): build workspace dependencies before docs (`f2a0d71`)

## v0.2.0 (2026-12-16)

### Features

- feat: add CSS dead-code elimination and update docs (`2db63b2`)
- feat: post-process generated vapor.css with Lightning CSS (#11) (`b5b39e5`)
- feat: add defineGlobalStyles for unscoped rules and @font-face (#7) (`a278207`)
- feat: add defineKeyframes macro and theme.keyframes support (#6) (`d1837e7`)
- feat(babel-plugin): resolve cross-file design token imports (#8) (`9f75373`)

## v0.1.1 (2026-12-16)

### Features

- feat: implement defineTheme and CUBE CSS theme layers (#1) (`ccf3cb7`)

## v0.1.0 (2026-12-16)

### Features

- feat(babel-plugin): emit buildCodeFrameError for unsupported expressions (#10) (`b41c286`)
- feat: support static expression evaluation and production class output (#4) (`30f9df3`)

### Refactors

- refactor: tighten domain types, flatten ast evaluator, and clean up test doubles (`84f0440`)
- refactor(core): reorganize domains, clean up logic, and add unit tests (`4088ea1`)

### Documentation

- docs: add RELEASING.md for release process (`4c6012d`)

### Tests

- test: match uncolored error message in code frame assertions (`c504024`)

### Maintenance

- ci: create GitHub Release automatically on v* tag publish (`dc44c49`)

