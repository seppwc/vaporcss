# Changelog

## v0.6.0 (2026-12-27)

### Features

- feat(plugin): support Vite 6, 7 and 8 (#53) (`2fecc9c`)

### Documentation

- docs: state that the types need TypeScript 5.4 (#54) (`671a9dc`)
- docs: describe 0.5.0 as the published version (#52) (`eba910c`)

## v0.5.0 (2026-12-27)

### Bug Fixes

- fix: check style properties and values in every project (#51) (`f58ca45`)

### Documentation

- docs: add a landing page and tutorials (#49) (`faa5019`)
- docs: add branch naming rule to agent guide (#48) (`19f5150`)
- docs: remove unreleased markers for v0.4.0 features (`084bd34`)

### Maintenance

- chore: add a workflow that bumps and tags a release (#50) (`5c0e1bb`)

## v0.4.0 (2026-12-24)

### Features

- feat: support theme-defined responsive and container query aliases (#39) (#47) (`4a15424`)
- feat: add defineVariant for type-safe style variants (#38) (#46) (`e3e1653`)

## v0.3.3 (2026-12-23)

### Bug Fixes

- fix(vite): ensure virtual CSS includes styles on cold dev load (#45) (`b01b998`)

## v0.3.2 (2026-12-23)

### Bug Fixes

- fix(plugin): inject dev stylesheet in Vite serve mode and add React example (#44) (`993f7ab`)

### Tests

- test(plugin): add bundler build integration tests for rolldown, rollup, and vite (#17) (`397e5d8`)

## v0.3.1 (2026-12-17)

### Refactors

- refactor(plugin): adopt composition adapters, raw babel entry, and update docs (`6aa7caf`)
- refactor(plugin): move babel plugin to transforms directory (`a0aa0fe`)

## v0.3.0 (2026-12-17)

### Features

- feat: add @vaporcss/plugin with bundler subpath exports (#41) (`3bd8bc1`)
- feat(docs): add looping two-pane demos across docs pages (`d0bc391`)
- feat(docs): add looping two-pane intro demo (`08de6c6`)

### Bug Fixes

- fix(docs): respect basePath in header logo link and root redirect (`84eab2b`)
- fix(docs): set browser tab title on docs home page (`8427c0d`)
- fix(docs): add VaporCSS metadata, page titles, round favicon, and dev polling (`b0a0da3`)

### Refactors

- refactor: adopt unplugin for Vite and Rollup plugins (#15) (`5cc3f9d`)

### Documentation

- docs: center README subtitle with align attribute (`42634f9`)
- docs: add badges to READMEs (`39bf4dc`)
- docs: update READMEs and remove pre-release notice (`c5b2135`)
- docs: add documentation upkeep rules to AGENTS.md (`9aa2623`)
- docs: add AI policy and update contributing and agent guidelines (`3cb7718`)
- docs(intro): place intro demo between first two headings (`0b200fe`)
- docs: refine home page meta description (`c6b3052`)

### Maintenance

- chore: remove legacy plugin packages (#41) (`cc4fc6a`)
- chore: enforce minimum Node/TS versions and drop remote tsconfig schemas (`5b2df80`)
- ci: require release environment for npm publish (`acec485`)
- chore: remove redundant .cursor/rules files (`a692316`)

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

