import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'ghost' | 'buy' | 'sell';

@Component({
  selector: 'atb-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button [attr.type]="type()" [disabled]="disabled()" [class]="variant()" [attr.aria-pressed]="pressed()"><ng-content /></button>`,
  styles: `
    :host { display: inline-block; }
    button { font: inherit; font-size: 12px; font-weight: 600; letter-spacing: .02em; padding: 6px 12px; border-radius: 4px; border: 1px solid transparent; cursor: pointer; color: #e6edf3; }
    button:disabled { opacity: .45; cursor: not-allowed; }
    .primary { background: #2f6feb; }
    .ghost { background: transparent; border-color: #3d444d; }
    .ghost[aria-pressed='true'] { background: #30363d; }
    .buy { background: #1a7f37; }
    .sell { background: #cf222e; }
    button:focus-visible { outline: 2px solid #58a6ff; outline-offset: 2px; }
  `,
})
export class ButtonComponent {
  readonly variant = input<ButtonVariant>('primary');
  readonly type = input<'button' | 'submit'>('button');
  readonly disabled = input(false);
  readonly pressed = input<boolean | null>(null);
}
