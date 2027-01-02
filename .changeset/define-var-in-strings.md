---
"@vaporcss/plugin": patch
---

Write `var()` for a `defineVar` variable inside a template string or a concatenated string. `` `1px solid ${ink}` `` gave the bare variable name before, which browsers ignore. A variable used as the value of another computed key no longer replaces that key.
