import { Component, computed, inject } from '@angular/core';
import { RegistrationDemo, type StageStatus } from './registration-demo';

@Component({
  selector: 'app-stages',
  templateUrl: './stages.html',
})
export class Stages {
  protected readonly demo = inject(RegistrationDemo);
  protected readonly bypassed = computed(
    () => !this.demo.syncEnabled() && !this.demo.asyncEnabled(),
  );

  protected label(status: StageStatus): string {
    switch (status) {
      case 'bypassed':
        return $localize`:@@status.bypassed:Bypassed`;
      case 'notExecuted':
        return $localize`:@@status.notExecuted:Not executed`;
      case 'pending':
        return $localize`:@@status.pending:Checking`;
      case 'passed':
        return $localize`:@@status.passed:Passed`;
      case 'failed':
        return $localize`:@@status.failed:Failed`;
      case 'unavailable':
        return $localize`:@@status.unavailable:Server unreachable`;
    }
  }
}
