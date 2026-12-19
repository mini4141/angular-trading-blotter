import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'atb-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<section [attr.aria-label]="title()"><header><h2>{{ title() }}</h2><ng-content select="[panel-actions]" /></header><div class="body"><ng-content /></div></section>`,
  styles: `
    :host { display: block; min-height: 0; }
    section { display: flex; flex-direction: column; height: 100%; background: #161b22; border: 1px solid #30363d; border-radius: 6px; }
    header { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 12px; border-bottom: 1px solid #30363d; }
    h2 { margin: 0; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: .06em; color: #8d96a0; }
    .body { flex: 1; min-height: 0; padding: 8px 12px; overflow: auto; }
  `,
})
export class PanelComponent {
  readonly title = input.required<string>();
}
