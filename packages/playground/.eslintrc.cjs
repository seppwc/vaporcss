/** @type {import("eslint").Linter.Config} */
module.exports = {
    root: true,
    extends: ["@vaporcss/eslint-config/react.js"],
    parser: "@typescript-eslint/parser",
    parserOptions: {
      project: true,
    },
  };