import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { ICellRendererParams } from 'ag-grid-community';

interface Sizes {
  bidSize: number;
  askSize: number;
}

/** Bid size against ask size as a two-coloured bar. Plain component or AG Grid cell renderer (row data has the sizes). */
@Component({
  selector: 'atb-depth-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="bar" role="meter" aria-label="bid share of depth" [attr.aria-valuenow]="bidPct()" aria-valuemin="0" aria-valuemax="100">
    <span class="bid" [style.width.%]="bidPct()"></span><span class="ask" [style.width.%]="100 - bidPct()"></span></div>`,
  styles: `
    :host { display: flex; align-items: center; height: 100%; }
    .bar { display: flex; width: 100%; height: 8px; border-radius: 2px; overflow: hidden; background: #21262d; }
    .bid { background: #2ea04366; } .ask { background: #f8514966; }
  `,
})
export class DepthBarComponent implements ICellRendererAngularComp {
  readonly bidSize = input(0);
  readonly askSize = input(0);
  readonly sizes = linkedSignal<Sizes>(() => ({ bidSize: this.bidSize(), askSize: this.askSize() }));
  readonly bidPct = computed(() => {
    const { bidSize, askSize } = this.sizes();
    const total = bidSize + askSize;
    return total === 0 ? 50 : Math.round((bidSize / total) * 100);
  });

  agInit(params: ICellRendererParams<Sizes>) {
    if (params.data) this.sizes.set({ bidSize: params.data.bidSize, askSize: params.data.askSize });
  }

  refresh(params: ICellRendererParams<Sizes>): boolean {
    this.agInit(params);
    return true;
  }
}
