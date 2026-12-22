import { Component, computed, input } from '@angular/core';
import type { FieldTree } from '@angular/forms/signals';

@Component({
  selector: 'app-field-errors',
  templateUrl: './field-errors.html',
  host: { '[id]': 'errorId()', class: 'field-errors', 'aria-live': 'polite' },
})
export class FieldErrors {
  readonly field = input.required<FieldTree<unknown>>();
  readonly errorId = input.required<string>();

  /** Two stages may report the same problem. The inspector lists both. */
  protected readonly messages = computed(() => {
    const state = this.field()();
    if (!state.touched() && !state.dirty()) return [];
    return [...new Set(state.errors().map((error) => error.message))];
  });
}
