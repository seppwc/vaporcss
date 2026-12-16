# Changelog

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

