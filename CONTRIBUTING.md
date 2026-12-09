# Contributing

1. Open an issue describing the user need or defect before broad work.
2. Keep changes focused on one reviewed outcome and use English in code and
   project documentation.
3. Keep user-facing text in the English and Spanish i18n catalogs.
4. Generate client types from the approved OpenAPI contract; do not duplicate
   API definitions by hand.
5. Run formatting, lint, type checks, tests/coverage, and build.
6. Submit a pull request using the repository template. Never include
   credentials or real user/business data.

Install the local pre-push hook with `npm run hooks:install`. CI is the
authoritative merge gate.
