import { Component, LOCALE_ID, inject } from '@angular/core';
import { Inspector } from './inspector/inspector';
import { Migration } from './migration/migration';
import { Understand } from './migration/understand';
import { RegistrationForm } from './registration/registration-form';
import { Stages } from './registration/stages';

@Component({
  selector: 'app-root',
  imports: [Inspector, Migration, RegistrationForm, Stages, Understand],
  templateUrl: './app.html',
})
export class App {
  protected readonly locale = inject(LOCALE_ID);
  protected readonly locales = [
    { code: 'en', name: 'English' },
    { code: 'de', name: 'Deutsch' },
  ];
}
