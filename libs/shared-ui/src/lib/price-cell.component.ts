import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, linkedSignal, signal } from '@angular/core';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { ICellRendererParams } from 'ag-grid-community';

export type PriceDirection = 'up' | 'down' | 'flat';

/** A price with an up/down marker. Works as a plain component (`value` input) and as an AG Grid cell renderer. */
@Component({
  selector: 'atb-price-cell',
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="price" [class]="direction()" [attr.data-direction]="direction()">{{ current() | number: '1.3-3' }}<i aria-hidden="true">{{ direction() === 'up' ? '▲' : direction() === 'down' ? '▼' : '' }}</i></span>`,
  styles: `
    .price { font-variant-numeric: tabular-nums; font-family: ui-monospace, 'Cascadia Mono', monospace; }
    i { font-style: normal; font-size: 9px; margin-left: 3px; display: inline-block; width: 8px; }
    .up { color: #3fb950; }
    .down { color: #f85149; }
  `,
})
export class PriceCellComponent implements ICellRendererAngularComp {
  readonly value = input<number | null>(null);
  readonly current = linkedSignal(() => this.value());
  readonly direction = signal<PriceDirection>('flat');

  agInit(params: ICellRendererParams<unknown, number>) {
    this.current.set(params.value ?? null);
  }

  refresh(params: ICellRendererParams<unknown, number>): boolean {
    this.update(params.value ?? null);
    return true;
  }

  update(next: number | null) {
    const prev = this.current();
    if (prev !== null && next !== null && next !== prev) this.direction.set(next > prev ? 'up' : 'down');
    this.current.set(next);
  }
}
