---
"@vaporcss/plugin": patch
---

Keep the fallback values when `defineVar` gets an array or a constant, also one imported from another file. `defineVar(["Inter", "sans-serif"])` compiled to a variable without a fallback before.
