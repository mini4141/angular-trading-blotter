import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

@Component({
  selector: 'atb-filter-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<label><span>{{ label() }}</span>
    <input type="search" [attr.list]="listId()" [value]="value()" (input)="value.set($any($event.target).value)" [placeholder]="placeholder()" />
    <datalist [id]="listId()">@for (o of options(); track o) {<option [value]="o"></option>}</datalist></label>`,
  styles: `
    label { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; color: #8d96a0; }
    input { font: inherit; color: #e6edf3; background: #0d1117; border: 1px solid #3d444d; border-radius: 4px; padding: 5px 8px; min-width: 220px; }
    input:focus-visible { outline: 2px solid #58a6ff; }
  `,
})
export class FilterInputComponent {
  readonly label = input('Filter');
  readonly placeholder = input('');
  readonly options = input<string[]>([]);
  readonly listId = input('atb-filter-options');
  readonly value = model('');
}
