import { Component, input } from '@angular/core';

@Component({
  selector: 'app-code-block',
  templateUrl: './code-block.html',
})
export class CodeBlock {
  readonly caption = input.required<string>();
  readonly code = input.required<string>();
}
