import { DecimalPipe, JsonPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RegistrationDemo, type Stage } from '../registration/registration-demo';
import { translationIdOf } from '../validation/format-validation-error';
import { TraceStore } from './trace';

@Component({
  selector: 'app-inspector',
  imports: [DecimalPipe, JsonPipe],
  templateUrl: './inspector.html',
})
export class Inspector {
  protected readonly errors = inject(RegistrationDemo).errors;
  protected readonly traces = inject(TraceStore).traces;
  protected readonly translationIdOf = translationIdOf;

  private readonly stageNumbers: Record<Stage, number> = { sync: 1, async: 2, submit: 3 };

  protected stageNumber(stage: Stage): number {
    return this.stageNumbers[stage];
  }
}
