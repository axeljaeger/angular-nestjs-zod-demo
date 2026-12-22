import { Component, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FieldErrors } from './field-errors';
import { RegistrationDemo, type PresetName } from './registration-demo';

@Component({
  selector: 'app-registration-form',
  imports: [FormField, FieldErrors],
  templateUrl: './registration-form.html',
})
export class RegistrationForm {
  protected readonly demo = inject(RegistrationDemo);
  protected readonly form = this.demo.form;

  protected readonly presets: { name: PresetName; label: string }[] = [
    { name: 'valid', label: $localize`:@@preset.valid:Valid` },
    { name: 'shortPassword', label: $localize`:@@preset.shortPassword:Short password` },
    { name: 'mismatch', label: $localize`:@@preset.mismatch:Passwords differ` },
    { name: 'existingEmail', label: $localize`:@@preset.existingEmail:Email taken` },
    { name: 'bypassAsync', label: $localize`:@@preset.bypassAsync:Email taken, stage 2 off` },
    { name: 'bypassBoth', label: $localize`:@@preset.bypassBoth:Invalid, stages 1 and 2 off` },
  ];

  protected submit(event: Event): void {
    event.preventDefault();
    void this.demo.submit();
  }
}
