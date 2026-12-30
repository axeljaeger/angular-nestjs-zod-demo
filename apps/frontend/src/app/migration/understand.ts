import { Component, signal } from '@angular/core';
import EXCERPTS from '../../generated/excerpts.json';
import { CodeBlock } from '../shared/code-block';

@Component({
  selector: 'app-understand',
  imports: [CodeBlock],
  templateUrl: './understand.html',
})
export class Understand {
  protected readonly topics = [
    {
      label: $localize`:@@code.schema.label:Shared schema`,
      text: $localize`:@@code.schema.text:Rules and types come from one definition. It contains no text and knows neither Angular nor NestJS.`,
      excerpts: [EXCERPTS.schema],
    },
    {
      label: $localize`:@@code.angular.label:Angular form`,
      text: $localize`:@@code.angular.text:Signal Forms accepts the schema as it is, because Zod implements Standard Schema.`,
      excerpts: [EXCERPTS.form],
    },
    {
      label: $localize`:@@code.styles.label:Error styles`,
      text: $localize`:@@code.styles.text:No field needs its own class binding. One provider lets Signal Forms set the familiar ng-* classes on every field, and one CSS rule turns invalid fields red, whichever stage found the error.`,
      excerpts: [EXCERPTS.statusClasses, EXCERPTS.statusStyles],
    },
    {
      label: $localize`:@@code.nest.label:NestJS endpoint`,
      text: $localize`:@@code.nest.text:NestJS validates every parameter that declares a schema. A small subclass of its pipe puts the errors into the shared format. The controller receives parsed, typed data.`,
      excerpts: [EXCERPTS.controller, EXCERPTS.pipe],
    },
    {
      label: $localize`:@@code.messages.label:Messages`,
      text: $localize`:@@code.messages.text:Backend and schema only send codes and numbers. The browser turns them into text in one place.`,
      excerpts: [EXCERPTS.zodConfig, EXCERPTS.formatter],
    },
  ];
  protected readonly selected = signal(this.topics[0]!);
}
