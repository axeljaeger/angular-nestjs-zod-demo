import { Component } from '@angular/core';
import { CodeBlock } from '../shared/code-block';

/** Illustrative only. The application to migrate has not been inspected. */
const BEFORE = `// shared interface, maintained by hand
export interface Registration {
  email: string;
  password: string;
}

// Angular
email: ['', [Validators.required, Validators.email]],
password: ['', [Validators.required, Validators.minLength(8)]],

// NestJS
export class RegistrationDto {
  @IsNotEmpty() @IsEmail()
  email!: string;

  @IsNotEmpty() @MinLength(8)
  password!: string;
}`;

const AFTER = `// shared contract: rules and type in one place
export const RegistrationSchema = z.object({
  email: z.email(),
  password: z.string().min(8),
});
export type Registration = z.output<typeof RegistrationSchema>;

// Angular
form(model, (path) => validateStandardSchema(path, RegistrationSchema));

// NestJS
@Post()
register(
  @Body(new ZodValidationPipe(RegistrationSchema)) body: Registration,
) {}`;

@Component({
  selector: 'app-migration',
  imports: [CodeBlock],
  templateUrl: './migration.html',
})
export class Migration {
  protected readonly before = BEFORE;
  protected readonly after = AFTER;
  protected readonly beforeCaption = $localize`:@@migration.before:Before (illustrative)`;
  protected readonly afterCaption = $localize`:@@migration.after:After (illustrative)`;
}
