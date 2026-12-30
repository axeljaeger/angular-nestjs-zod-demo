# Architecture

## Who owns what

```mermaid
flowchart LR
  contracts["libs/contracts<br/>schemas, types, error codes, issue mapper"]
  frontend["apps/frontend<br/>form, HTTP, text, inspector"]
  backend["apps/backend<br/>request validation, business rules"]
  contracts --> frontend
  contracts --> backend
  frontend -- "JSON over /api" --> backend
```

`libs/contracts` depends on Zod only. The frontend and backend never import each other.

## Three stages

```mermaid
sequenceDiagram
  participant U as User
  participant F as Angular form
  participant S as NestJS
  U->>F: edits a field
  F->>F: stage 1: RegistrationSchema
  opt email passed stage 1
    F->>S: stage 2: POST /api/validation/email
    S-->>F: 200 available, or 200 with errors
  end
  U->>F: submits
  F->>S: stage 3: POST /api/registration
  S->>S: RegistrationSchema, then email rule
  S-->>F: 200, 400 or 409
```

Stage 1 uses `validateStandardSchema` with a function that returns `undefined` while the stage is bypassed. Without validators the form is valid, so Angular's normal `submit` sends the raw model. The backend knows nothing about the bypass.

## Errors and text

```mermaid
flowchart LR
  zf["Zod issue in the browser"] --> map["mapZodIssue"]
  zb["Zod issue on the server"] --> mapb["mapZodError"]
  rule["email rule"] --> json
  mapb --> json["JSON: code, path, params"]
  map --> fmt["formatValidationError"]
  json --> fmt
  fmt --> text["localized message"]
```

Every error is `{ code, path, params }`. All paths end in the same `formatValidationError`, so a message cannot differ between browser and server.

- `null` and `undefined` count as missing and give `required`. An empty string is a value and fails the format or length rule.
- Zod removes the input from finalized issues. `mapZodError` therefore takes the parsed value as second argument. It only looks at whether a value is present and never copies it.
- If the backend sends a code the browser does not know, the browser shows it as `invalid`.

## HTTP API

| Request | Answers |
| --- | --- |
| `GET /api/health` | 200 `{ "status": "ok" }` |
| `POST /api/validation/email` | 200 `{ "available": true, "errors": [] }`, 200 with `available: false` and `emailAlreadyRegistered`, or 400 for an invalid address |
| `POST /api/registration` | 200 `{ "status": "accepted" }`, 400 for schema errors, 409 for a taken address |

Answering "taken" is a successful check, so the email endpoint uses 200 for it. Validation failures have this body:

```json
{
  "code": "VALIDATION_FAILED",
  "errors": [{ "code": "minLength", "path": ["password"], "params": { "minimum": 8 } }]
}
```

Other failures only carry a code: `MALFORMED_REQUEST` (400), `PAYLOAD_TOO_LARGE` (413), `NOT_FOUND` (404), `REQUEST_FAILED` or `UNEXPECTED_ERROR`. Parser messages are dropped, because they quote the request text and that may contain a password.

`existing@example.com` is the one address that counts as taken. A real application needs a unique constraint in the database, because another request can take the address between check and insert.

## Decisions

**Server errors are kept beside the form.** Angular can store errors returned by a submit action, but it clears them only when that one field changes. A password mismatch shown on the second field would survive a correction of the first, and would block sending the same data again. The demo feeds server errors in through `validateTree` and drops them on any edit.

**The submit button clears the last verdict.** `[formRoot]` calls Angular's `submit` directly, and that stops on known errors, including those of the last submission. The button's `click` handler clears them first. Browsers also fire `click` on it when Enter submits the form.

**NestJS runs the schema.** The built-in `StandardSchemaValidationPipe` is registered globally and validates every parameter that declares a `schema`. `ContractValidationPipe` extends it only to answer in the shared error format.

**Error styles come from Signal Forms.** Unlike Reactive Forms, Signal Forms sets no status classes by default. `provideSignalFormsConfig({ classes: NG_STATUS_CLASSES })` in `bootstrap.ts` turns on `ng-invalid`, `ng-touched`, `ng-dirty` and the others for every `[formField]`. One rule in `styles.css` uses them, so no template binds an error class. It waits for `ng-touched` or `ng-dirty`, as the messages do, so an untouched empty form is not red. For other names, for example those of a CSS framework, pass your own map: `classes: { 'is-invalid': ({ state }) => state().invalid() && state().touched() }`.

**A failed availability check does not block the form.** It says nothing about the input. The form shows a notice, and stage 3 decides.

**Refinements use `when`.** By default Zod skips cross-field rules once any field has the wrong type. An empty age would then hide a password mismatch.

**`import * as z from 'zod'`.** With `import { z }`, the bundler kept all Zod locales. The namespace import reduced the lazy app chunk from 746 kB to 384 kB before compression.

**Contracts are compiled first.** Backend and frontend import `libs/contracts/dist`. `pnpm dev` keeps it up to date.
