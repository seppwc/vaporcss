/** @type {import("eslint").Linter.Config} */
module.exports = {
  root: true,
  extends: ["@vaporcss/eslint-config/library.js"],
  parser: "@typescript-eslint/parser",
  parserOptions: {
    project: true,
  },
  ignorePatterns: ["tests/fixtures/**"],
};
