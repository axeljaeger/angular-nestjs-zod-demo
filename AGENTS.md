# Agent instructions

Read docs/implementation-handover.md before implementing. Read deployment/HANDOVER.md only for the separate deployment assignment.

- Preserve Angular Signal Forms, NestJS and shared Zod 4 schemas; never replace NestJS for hosting convenience.
- Keep shared contracts independent of frameworks and localization.
- Use native Standard Schema and HTTP validation APIs; verify installed typings.
- Backend validation is always authoritative. Frontend bypass must send real invalid requests.
- Use native Angular runtime JSON localization and appropriate published angular-i18n-tools tooling; do not modify that upstream repository.
- Local Node.js and pnpm execution is mandatory; Docker, cloud accounts and databases are not prerequisites.
- Never store or log passwords; sanitize inspector and errors.
- Implement and test actual behavior, not mock traces. Run builds, tests and browser checks where available.
- Keep deployment optional and separate. Do not provision paid resources.
- Report versions, commands, results, deviations and unverified assumptions.

## Workspace and build tooling
Use plain pnpm workspaces, not Nx. Avoid webpack entirely. Use Angular CLI's modern application builder and native NestJS/TypeScript compilation with ESM-compatible backend and shared contracts. Verify decorator metadata and compiled Node execution.
