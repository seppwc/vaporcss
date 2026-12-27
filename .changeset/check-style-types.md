---
"vaporcss": minor
---

Report misspelled properties and invalid values in `defineStyles`, `defineTheme`, `defineVariant`, `defineKeyframes` and `defineGlobalStyles`. Projects without named queries accepted anything before. Style blocks that contain mistakes, spread objects without `as const`, and nested selectors without `&`, `:` or `@` may now fail the type check. The compiled CSS does not change.

- `VariantProps` returns the variant options instead of `never`.
- Named breakpoints and containers type-check next to properties with fixed values, such as `flexDirection`, on TypeScript before 5.9.
- `defineVar` and theme tokens return `CssVariableReference`, which every property accepts.
- `defineGlobalStyles` accepts the descriptors of `@font-face`, `@page`, `@property`, `@counter-style` and similar at-rules.
