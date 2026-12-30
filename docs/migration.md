# Migration guide

The source of the application to migrate has not been inspected. The examples are illustrative.

## Before and after

Today a rule typically exists three times: as `Validators.minLength(8)` in Angular, as `@MinLength(8)` in a NestJS DTO, and as a separate TypeScript interface. Afterwards it exists once:

```ts
export const RegistrationSchema = z.object({
  email: z.email(),
  password: z.string().min(8),
});
export type Registration = z.output<typeof RegistrationSchema>;
```

Angular uses it with `validateStandardSchema(path, RegistrationSchema)`, NestJS with `@Body({ schema: RegistrationSchema })` and its built-in `StandardSchemaValidationPipe` (NestJS 12).

## One endpoint at a time

1. Create the contracts package with one schema.
2. Register `StandardSchemaValidationPipe` globally, next to the existing `ValidationPipe`. It skips every parameter without a `schema`. Then add `{ schema }` to one route and leave class-validator for all others. Type the parameter with the inferred type, not a DTO class, so that the global pipe ignores it.
3. If clients depend on the current error format, translate `VALIDATION_FAILED` into it in an exception filter. Switch the format later, as a separate change.
4. Compare old and new behavior with the existing API tests, especially for empty strings, unknown keys and numbers sent as text.
5. Move the matching Angular form.

Backend and frontend steps are independent. An existing Reactive Form can call `RegistrationSchema.safeParse` in a validator until it moves to Signal Forms.

## What to watch

- **Error format.** `StandardSchemaValidationPipe` answers with text messages by default. Its `exceptionFactory` can change that, but receives only the issues. `ContractValidationPipe` in this repository overrides `validate` instead, because telling a missing field from a wrong type needs the value.
- **Forgotten schemas.** A parameter without `schema` is not validated, and nothing warns about it. Cover each route with a test that sends invalid data.
- **Unknown keys.** `z.object` drops them silently. Use `z.strictObject` where the old DTOs used `forbidNonWhitelisted`.
- **Optional and nullable.** `optional()` allows a missing key, `nullable()` allows `null`. DTOs often mixed the two under `@IsOptional()`, which allows both. `nullish()` matches that.
- **Coercion, defaults and transforms.** Input and output types then differ. The form model has the input type. The controller receives the output type. Parsing never changes the form model.
- **Number fields.** An empty number input is `null` in the form model. The schema rejects it, so `null` appears only in the form type.
- **Form element.** `[formRoot]` replaces `novalidate`, the `(submit)` handler and `preventDefault()`.
- **Status classes.** Signal Forms does not set `ng-invalid` and the other `ng-*` classes by default. Add `provideSignalFormsConfig({ classes: NG_STATUS_CLASSES })` once, and existing error styles that select these classes on form fields keep working. `NG_STATUS_CLASSES` comes from `@angular/forms/signals/compat`.
- **Cross-field rules.** Use `refine` with `path`, and `when` if the rule should run while other fields are still invalid.
- **Server-only rules.** Uniqueness, permissions and anything that needs data stay in services, but use the same error format.
- **OpenAPI.** `@nestjs/swagger` reads DTO decorators. Zod can produce JSON Schema with `z.toJSONSchema`. Plan this before you delete the DTOs.
- **Bundle size.** Zod ships to the browser. Measure it in your own app.
- **One Zod instance.** Libraries and app must resolve to the same Zod copy, or localized messages stop working. Declare Zod as a peer dependency of the contracts package.
- **Rollout.** A stricter rule reaches the server before cached browser bundles know it. Users then see the server's error, correctly translated. Loosening works the other way around: deploy the server first.

## Costs in short

You gain one place for rules, types and error codes. You pay with a new shared package, coordinated releases and a new source for API documentation. For an application with few forms and no shared rules, this may not be worth it.
