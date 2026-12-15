// This configuration only applies to the package manager root.
/** @type {import("eslint").Linter.Config} */
module.exports = {
  root: true,
  extends: ["@vaporcss/eslint-config/library.js"],
  ignorePatterns: ["apps/**", "packages/**"],
};
