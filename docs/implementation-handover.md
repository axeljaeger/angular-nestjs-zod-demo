# Implementation handover — Angular + NestJS shared Zod validation showcase

## Objective and scope
Build a complete developer-oriented technical pitch for migrating an existing Angular + NestJS application from duplicated validation to shared Zod schemas. Show runtime validation, inferred types, composability, consistent localized errors, native framework integration, backend authority, testability and incremental adoption. Explain costs and limitations. The existing application's source has not been inspected; label before-state examples illustrative.

Use current mutually compatible stable Angular (prefer 22+), native zoneless Signal Forms, NestJS, Zod 4, TypeScript, Node LTS and pnpm. Verify APIs against installed typings and official docs. Use plain pnpm workspaces only; do not introduce Nx. Use Angular CLI with the modern esbuild-based application builder and native NestJS/TypeScript tooling. Prefer native ESM for backend and shared contracts, with compatible NodeNext module resolution and explicit runtime exports. Do not use webpack. Verify NestJS decorator metadata, workspace imports and compiled Node execution; prefer tsc for backend compilation and avoid bundling unless a deployment target specifically requires it (without webpack). No Reactive Forms, template-driven forms, ngx-translate, Transloco, class-validator/class-transformer for new validation, database, authentication, SSR, cloud dependencies or custom validation framework. NestJS is mandatory.

## Repository and boundaries
Use apps/frontend, apps/backend, libs/contracts, docs, tests/e2e, deployment and .github/workflows as appropriate. Shared contracts own schemas, inferred input/output types, structured error union and issue mapper; no Angular, NestJS or localization dependencies. Angular owns UI, form validation, HTTP, localization and inspector. NestJS owns request validation, business rules and endpoints. Keep deployment separate.

## Shared schemas
Compose reusable EmailSchema (z.email()), PasswordSchema (z.string().min(8).max(64)), EmailAvailabilitySchema (object with email), and RegistrationSchema (name string min 3 max 50, email, password, confirmPassword string, age integer 18–120, acceptTerms boolean). Use shared constants where helpful. Cross-field refinement emits custom issues at confirmPassword for passwordMismatch and acceptTerms for termsRequired. Test refinement execution when unrelated fields are invalid; adjust using supported Zod refinement APIs if needed. No localized messages in schemas. Infer z.input and z.output types; do not duplicate constraints in Angular or DTO decorators. Handle empty numeric input and transformations explicitly; do not assume parsed output updates form model.

## Error contract and mapper
Use a serializable discriminated union with code-specific typed params and path (string|number)[]. Envelope: {code:'VALIDATION_FAILED',errors:[...]}. Codes include minLength/maxLength (minimum/maximum), minValue/maxValue (minimum/maximum), required, invalidType, invalidEmail, invalidInteger, passwordMismatch, termsRequired, emailAlreadyRegistered and invalid fallback. Extend as needed. Normalize both raw issues from Zod customError and finalized safeParse issues using correct types; do not assume finalized issues contain input. Extract actual constraint metadata, support nested paths/indices, distinguish missing from empty, and preserve inclusive/exclusive semantics. Never expose sensitive input or raw Zod issues. Separate malformed requests, transport failures and unexpected errors.

## Three validation stages
1. Synchronous frontend: use form(model, path => validateStandardSchema(path, RegistrationSchema)) directly where supported. Native field directives, submission and errors; immediate feedback without HTTP. Test required/format/length/numeric/cross-field behavior.
2. Asynchronous backend: native Signal Forms validateHttp (verify actual API), email availability endpoint using EmailAvailabilitySchema. Show debounce, pending state, local prerequisites, cancellation/stale responses, structured localized errors and network failures separately. Do not recreate native infrastructure.
3. Authoritative submit: NestJS validates entire request with RegistrationSchema and repeats business rules. Always enabled, never trusts client or previous checks.

Provide independent toggles for stages 1 and 2, locked enabled stage 3, and bypass-both action. Bypass must actually send invalid raw model to backend, not merely hide errors. Use supported conditional validation; if unavailable use explicit demonstration submission path and document it. Never add backend bypass flag. Clear stale server errors appropriately.

## NestJS
Generic reusable ZodValidationPipe accepts schema, parses request, returns parsed output or structured HTTP validation error. Reuse for both endpoints. Routes:
- GET /api/health -> {status:'ok'}
- POST /api/validation/email -> validate EmailAvailabilitySchema and check availability.
- POST /api/registration -> validate RegistrationSchema, repeat availability check, return success without persistence.
Implement deterministic existing@example.com rule once in backend service, reused by both endpoints, not browser schema. Document expected availability HTTP response semantics and malformed JSON handling. Real applications require database uniqueness/concurrency enforcement. No real accounts, password storage or logging. Consider Swagger/OpenAPI migration.

## Localization
English and German mandatory, French optional. Native Angular $localize and loadTranslations, stable dot-separated custom IDs, named placeholders, one build, load translations before bootstrap and translatable module evaluation. Configure LOCALE_ID and locale data where needed; reload on locale change. Use ?locale=de convention.

Independent consumer of https://github.com/axeljaeger/angular-i18n-tools. Verify current published versions and tags. Prefer generator (documented example: npx @angular-i18n-tools/ng-generator@0.0.8 --project=frontend --source-locale=en --locales=de) and generated locale loader. Dynamic JSON imports are acceptable. Use @angular-i18n-tools/core catalog checks and GitHub Action axeljaeger/angular-i18n-tools@v1 with actual frontend project path. Recommend VS Code extension. Storybook optional, not required. Do not modify upstream. Investigate placeholder consistency support; document gaps rather than assume it exists.

Implement one Angular formatValidationError(error) switch with static extractable $localize tagged templates for all codes, e.g. $localize`:@@validation.minLength:Enter at least ${error.params.minimum}:minimum: characters.`. Use actual Angular extraction output for JSON structure and placeholder spelling/case. No dynamic translation IDs or hardcoded constraint numbers. Same formatter for all three stages.

Prefer browser-only global z.config({customError: issue => formatValidationError(mapZodIssue(issue))}) after translations load; ensure same Zod instance in frontend and contracts. Verify Standard Schema honors customization. If not, use thin Standard Schema wrapper with per-parse customization and document reason. No localized global configuration on backend, schema factories or custom validators unless justified.

## UI and inspector
Polished responsive developer showcase: Try it (registration fields, locale selector, toggles, presets, reset, submit, localized results); Understand it (actual shared schema, Angular/NestJS code, network activity, error codes/params, translation IDs/messages); Evaluate migration (before/after, benefits, trade-offs). Label demo and discourage real credentials. Show each stage enabled/bypassed/pending/passed/failed/not executed. Display actual runtime traces and sanitized HTTP status/timing/payloads, never password or confirmation. Prefer real source or generated excerpts; label illustrative examples separately.

## Demonstration scenarios
A. Short password: immediate localized error without network.
B. Otherwise valid existing@example.com: pending and async rejection.
C. Bypass both stages: actual invalid POST rejected, equivalent code/params and localized message.
D. Bypass async only: valid schema but existing email rejected on submit.
E. Change shared password min 8 to 12, rebuild/restart, both ends enforce 12 and EN/DE messages show 12 without catalog edits. Do not fake constraint change.
F. Mismatching passwords: confirmation field error locally and remotely.
G. Locale switch: all stages translated, same build.
H. Valid example submission succeeds.
I. Network failure distinguished from invalid input.

## Migration presentation
Illustrative before: Angular Validators.required/email/minLength, NestJS @IsNotEmpty/@IsEmail/@MinLength, separate TS interface. After: shared z.object schema, inferred type, validateStandardSchema and generic Zod pipe. Explain incremental endpoint-by-endpoint adoption, preserving public error compatibility. Discuss DTO decorators, OpenAPI, coercion/defaults/transforms, unknown keys, optional/nullable, cross-field rules, bundle size, library versioning, deployment synchronization, tests and server-only rules. Signal Forms migration and Zod migration are separable.

## Tests and verification
Shared tests: valid/invalid, composition, bounds, cross-field, raw/final mapping, missing/invalid types, nested paths, fallback, sensitive input exclusion.
NestJS integration: health, async invalid/available/unavailable, invalid/valid registration, business rule, malformed JSON, unknown API routes.
Angular/browser: native sync/async, pending/stale responses, bypass, server errors and clearing stale errors, EN/DE, placeholders, locale switching, success, network failure. At least one real end-to-end bypass test against NestJS. Verify constraint-change scenario.
CI: frozen lockfile install, typecheck, unit/integration/browser tests, builds, catalog checks; no hosting credentials.

## Local execution
Root scripts equivalent to pnpm install, dev, build, test, typecheck, extract-i18n, check:i18n. dev starts both with hot reload, Angular /api proxy, relative API URLs, configurable ports and clear URLs. Commit lockfile and document versions.
Production-like local mode: pnpm build && pnpm start, NestJS serves compiled Angular assets (serve-static acceptable), translations, SPA refresh; unknown API routes return API errors, configurable port. Separate static serving from core module where practical. No Docker/cloud/database. Demo works offline after dependencies installed.

## Documentation and completion
README quickstart, versions, architecture, tests, upstream relationship, deployment link. docs/architecture.md Mermaid diagrams for contracts, three stages, error/localization flow; docs/migration.md; docs/demo-script.md 5–10 minute walkthrough; docs/localization.md. Keep deployment optional.
Deliver working application, not scaffolding. Install, typecheck, build, test, run and verify browser where available. All scenarios, real backend enforcement, native APIs, localized dynamic metadata, upstream reuse, inspector and migration docs must work. Report exact versions, commands, build/test results, verified scenarios, architectural decisions, deviations, limitations and follow-ups. No hosting provisioning or upstream changes.

## References
https://angular.dev/guide/forms/signals
https://angular.dev/guide/forms/signals/validation
https://angular.dev/guide/i18n
https://angular.dev/api/localize/loadTranslations
https://angular.dev/api/localize/init/$localize
https://zod.dev/
https://zod.dev/error-customization
https://standardschema.dev/
https://docs.nestjs.com/pipes
https://github.com/axeljaeger/angular-i18n-tools
