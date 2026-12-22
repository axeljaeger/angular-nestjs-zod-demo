# Angular + NestJS shared Zod validation showcase

A technical pitch for migrating an existing Angular and NestJS application to shared Zod schemas, inferred types and consistent localized validation errors.

The planned demo has three stages: synchronous Angular Signal Forms validation, native asynchronous HTTP validation, and authoritative NestJS submission validation. Frontend checks can be bypassed to prove backend enforcement.

## Handover
- [Implementation assignment](docs/implementation-handover.md)
- [Independent deployment assignment](deployment/HANDOVER.md)

Implementation comes first. The baseline is local Node.js and plain pnpm workspaces (no Nx or webpack), without Docker, databases or cloud accounts. Public free hosting is optional.

Localization uses native Angular runtime JSON and appropriate tooling from [angular-i18n-tools](https://github.com/axeljaeger/angular-i18n-tools).

Status: planning only; application not yet implemented.
