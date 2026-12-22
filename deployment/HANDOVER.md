# Independent deployment handover

## Objective
After implementation is complete, optionally make the Angular + NestJS shared Zod validation showcase publicly accessible for free. Same repository, isolated deployment configuration. Local Node.js/pnpm remains baseline. No database, authentication, persistent state or external services. Preserve NestJS, shared schemas, three validation stages, bypass controls and native EN/DE runtime localization. Do not replace NestJS with Hono or duplicate logic.

## Provider selection
Time-box Cloudflare Workers + Static Assets feasibility first. If unreliable, choose one conventional free Node.js host (evaluate Render/Koyeb). Prefer native Node build/start over Docker; Docker only when justified. One public URL, same-origin /api, no paid resources, no artificial keepalive. Verify official current pricing, request/CPU/memory/startup/build/bandwidth/static limits, Node versions, idle behavior, card/account requirements, GitHub integration, URL and billing risks; record date. Seek approval before any potentially paid resource.

## Cloudflare feasibility
Test official nodejs_compat and HTTP server bridge with actual NestJS module, Express/Fastify adapter, initialization, DI, decorators/reflect metadata, body parsing, exception filters, Zod pipes, workspace bundling, ESM/CJS/dynamic imports and Node built-ins. Verify health, async email and registration endpoints, malformed JSON, unknown API routes, structured errors, static assets, translations and SPA routing. Measure cold initialization and request CPU where observable; distinguish local emulator from actual deployment. Reject fragile monkey patches, unsupported APIs, major framework modifications or paid CPU requirements. Do not claim free-tier compatibility from wrangler dev alone.

If feasible, keep deployment/cloudflare/worker.ts separate from ordinary Node entry point, reuse application module and initialization, avoid per-request initialization. Wrangler config (verify actual schema and paths): main Worker entry, current verified compatibility date, nodejs_compat, assets directory compiled Angular browser output, ASSETS binding, single-page-application fallback, run_worker_first for /api and /api/*. Static assets should not invoke Worker. Unknown API routes must return API errors, missing assets appropriate responses. Keep Cloudflare dependencies out of shared contracts.

## Conventional Node fallback
Use existing production-like mode serving Angular assets and API from NestJS. pnpm install --frozen-lockfile, pnpm build, pnpm start (adapt actual scripts). Listen 0.0.0.0, respect PORT, no persistent filesystem. Select one free provider; document native build/start, Node version, health, port, GitHub integration, free configuration, URL and cold starts. Render Blueprint or Koyeb native build as appropriate. Optional Docker only if needed: multi-stage, lockfile, LTS, compiled frontend/backend, production dependencies, non-root, .dockerignore, configurable port, one process, no Compose.

## Build and safety
Include browser bundles, CSS, translations/chunks, shared schemas, NestJS and runtime dependencies. One Angular build for all locales, ?locale=de works, relative API URLs. Reuse GET /api/health -> {status:'ok'}; no artificial keepalive. Public demo creates no accounts, stores/logs no passwords, sanitizes inspector and infrastructure logs, no secrets in assets, reasonable body size limits, safe malformed JSON handling, discourage real credentials. Consider lightweight abuse protection without paid services.

## Commands and CI
Root build/start remain ordinary Node; optional deploy and dev:worker/deploy:cloudflare if selected. Separate deployment workflow from implementation CI; deploy trusted code only after checks pass, least-privilege secrets, no committed credentials, PR/fork tests need no hosting credentials. Prefer provider GitHub integration if suitable. Do not modify upstream angular-i18n-tools or its pipeline.

## Verification
First inspect completed app and run existing local build/tests. Verify public URL if authorized credentials available: Angular assets and SPA refresh, EN/DE runtime locale selection and placeholders, sync/async pending and backend-only validation, bypass and authoritative submission, cross-field and successful submission, health, malformed JSON, unknown API routes, structured errors without sensitive values. Verify startup/idle/resource usage/free-tier behavior and deployment updates where observable. Distinguish emulator from public tests. If credentials unavailable, provide deployment-ready configuration and exact manual steps; do not claim deployed.

## Documentation and deliverables
deployment/README.md: provider and reasons, alternatives and Cloudflare findings even if rejected, architecture Mermaid diagram, dated free limits, accounts/credentials, build/deploy commands, GitHub setup, public URL, health, cold starts, troubleshooting, rollback/redeploy, limitations. Main README only short deployment link. Keep configs in deployment or provider-required root files; do not create unused provider configs. No paid resources, Kubernetes, database, separate repos, localized builds or cloud business logic.

Completion: provider selected, free conditions verified, Cloudflare evaluated, NestJS preserved, same repo config, local Node unaffected, build passes, all validation/localization works, reproducible instructions. Report selected provider, alternatives, compatibility findings, date/limits, architecture, changed files, commands, actual URL and verification if deployed, resource measurements, manual steps, limitations and deviations.

## References
https://developers.cloudflare.com/workers/
https://developers.cloudflare.com/workers/static-assets/
https://developers.cloudflare.com/workers/runtime-apis/nodejs/
https://developers.cloudflare.com/workers/platform/limits/
https://developers.cloudflare.com/workers/platform/pricing/
https://developers.cloudflare.com/workers/wrangler/
https://render.com/docs/free
https://www.koyeb.com/docs
https://docs.nestjs.com/recipes/serve-static
https://github.com/axeljaeger/angular-i18n-tools

## Build tooling constraint
Preserve plain pnpm workspaces and native ESM-compatible NestJS/TypeScript compilation. Do not introduce Nx or webpack for deployment. Provider-specific bundling (such as Wrangler's esbuild pipeline) is acceptable if needed and does not alter ordinary local execution.
