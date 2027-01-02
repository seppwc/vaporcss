---
"@vaporcss/plugin": patch
---

Write CSS rules in the same order on every build. Rules that sort equally are now ordered by the path of their module, and no longer by which module the bundler finished first. Where two classes on one element set the same property, a different one may win than before.
