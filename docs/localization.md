# Localization

The app uses Angular's `$localize` with JSON catalogs that are loaded at runtime. One build serves all languages. `?locale=de` selects German, everything else is English. Switching the language reloads the page.

`src/main.ts` loads the catalog first and imports the app afterwards. This way no `$localize` call can run too early.

## Add or change a text

1. Use a stable ID: `i18n="@@form.name"` in a template or `` $localize`:@@form.name:Name` `` in code.
2. Run `pnpm extract-i18n`. It rewrites `messages.en.json`.
3. Add the translation to `messages.de.json`. Keep placeholders such as `{$minimum}` exactly as they are.
4. Run `pnpm check:i18n`.

Validation messages live in `formatValidationError`. A new error code does not compile until it has a message there.

## Add a language

Add `messages.<locale>.json`, a loader entry in `src/locale-loader.ts`, the Angular locale data in `src/bootstrap.ts` and a link in `src/app/app.ts`.

## Use of angular-i18n-tools

- `@angular-i18n-tools/ng-generator` 0.0.8 created the locale loader, the catalogs and the extraction target.
- `@angular-i18n-tools/core` 0.0.3 checks for missing and orphaned translations.
- The GitHub Action `axeljaeger/angular-i18n-tools@v1` does the same on pull requests and marks the affected lines.
- The [VS Code extension](https://marketplace.visualstudio.com/items?itemName=axeljaeger.angular-i18n-tools-vscode) is recommended for editing.

Findings from December 2026, for the upstream project:

- The generator fails to start with `@angular-devkit/schematics` 22.3.2, which its version range allows. That version no longer exports `tools/index.js`. The generator ran here with both devkit packages pinned to 22.2.5.
- The published CLI 0.0.3 does not know `--duplicate-ids`, although the action has the matching input. Duplicates are therefore only an error in CI.
- Neither checks whether placeholders match between catalogs, or whether the source catalog is up to date. `apps/frontend/scripts/check-catalogs.mjs` covers both.
