# Angular + NestJS shared Zod validation showcase

One Zod schema validates a registration form in the browser and on the server. The app shows what changes when an existing Angular and NestJS application moves from duplicated validation to shared schemas, inferred types and one localized error format.

The form is checked in three stages:

1. **Browser, immediately.** Angular Signal Forms runs the shared schema on every edit.
2. **Server, while typing.** `validateHttp` asks NestJS whether the email address is free.
3. **Server, on submit.** NestJS parses the whole request with the same schema. This stage cannot be turned off.

Stages 1 and 2 can be bypassed in the UI. The form then really sends invalid data, and the server answers with the same codes, numbers and translated messages.

## Quickstart

You need Node.js 24 (22.22.3 or later also works) and pnpm. Docker, a database or a cloud account are not needed.

```sh
pnpm install
pnpm dev
```

Open http://localhost:4200, or http://localhost:4200/?locale=de for German.

To run the production build, where NestJS serves the Angular app and the API from one port:

```sh
pnpm build
pnpm start
```

Open http://localhost:3000.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Runs frontend and backend with reload. `WEB_PORT` (4200) and `PORT` (3000) set the ports. |
| `pnpm build`, `pnpm start` | Builds everything, then serves it. `PORT` (3000) and `HOST` (127.0.0.1) are configurable. |
| `pnpm typecheck` | Checks all projects, including Angular templates and tests. |
| `pnpm test` | Runs contract, backend and Angular tests. |
| `pnpm e2e` | Runs browser tests against the built app. Needs `pnpm build` and once `pnpm exec playwright install chromium`. |
| `pnpm verify:constraint-change` | Raises the password minimum to 12 in a temporary copy, rebuilds it and runs the browser tests there. |
| `pnpm extract-i18n` | Updates the English source catalog. |
| `pnpm check:i18n` | Finds missing, orphaned and outdated translations and differing placeholders. |

Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to use an installed Chromium instead of the one Playwright downloads.

## Structure

| Path | Content |
| --- | --- |
| `libs/contracts` | Schemas, inferred types, error contract and the mapping from Zod issues. No Angular, NestJS or text. |
| `apps/backend` | NestJS, compiled with `tsc` to native ES modules. |
| `apps/frontend` | Angular with Signal Forms, built with the Angular CLI. |
| `tests/e2e` | Playwright tests for the demo scenarios. |

Main versions: Angular 22.3, NestJS 12.7, Zod 4.6, TypeScript 6.0, pnpm 12.30. Exact versions are in `pnpm-workspace.yaml` and the lockfile. TypeScript stays on 6.0 because Angular 22 does not accept 7.

## Documentation

- [Architecture](docs/architecture.md)
- [Migration guide](docs/migration.md)
- [Localization](docs/localization.md)
- [Demo script](docs/demo-script.md)
- [Original implementation assignment](docs/implementation-handover.md)
- [Deployment assignment](deployment/HANDOVER.md), separate and optional

Localization uses Angular's own runtime JSON catalogs and the published packages of [angular-i18n-tools](https://github.com/axeljaeger/angular-i18n-tools). This repository only consumes them.

This is a demo. It stores nothing and creates no accounts. Do not enter a real password.
