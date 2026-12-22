import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localeDe from '@angular/common/locales/de';
import { LOCALE_ID, type ApplicationRef } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { traceInterceptor } from './app/inspector/trace';
import { installLocalizedZodMessages } from './app/validation/localized-zod-messages';
import type { SupportedLocale } from './locale-loader';

export function bootstrap(locale: SupportedLocale): Promise<ApplicationRef> {
  registerLocaleData(localeDe);
  installLocalizedZodMessages();

  return bootstrapApplication(App, {
    providers: [
      { provide: LOCALE_ID, useValue: locale },
      provideHttpClient(withInterceptors([traceInterceptor])),
    ],
  });
}
