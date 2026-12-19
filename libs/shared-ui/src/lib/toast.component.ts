import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export interface Toast {
  id: string;
  kind: 'info' | 'success' | 'error';
  text: string;
}

@Component({
  selector: 'atb-toasts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ol aria-live="polite">
    @for (t of toasts(); track t.id) {
      <li [class]="t.kind" role="status"><span>{{ t.text }}</span><button type="button" aria-label="dismiss" (click)="dismiss.emit(t.id)">×</button></li>
    }
  </ol>`,
  styles: `
    ol { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
    li { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 8px 10px; border-radius: 4px; font-size: 12px; background: #21262d; border-left: 3px solid #58a6ff; }
    li.success { border-left-color: #3fb950; } li.error { border-left-color: #f85149; }
    button { background: none; border: 0; color: #8d96a0; cursor: pointer; font-size: 14px; }
  `,
})
export class ToastsComponent {
  readonly toasts = input<Toast[]>([]);
  readonly dismiss = output<string>();
}
