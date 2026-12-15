/** @type {import("stylelint").Config} */
export default {
  extends: ["stylelint-config-standard"],
  rules: {
    // BEM-ish kebab names with a component prefix: .sheet-row-expansion.
    "selector-class-pattern": "^[a-z][a-z0-9]*(-[a-z0-9]+)*$",
    // The table of contents in globals.css reads better as plain strings.
    "import-notation": "string",
    // Font stacks live in custom properties, where family names keep their case.
    "value-keyword-case": ["lower", { ignoreProperties: [/^--/] }],
  },
};
