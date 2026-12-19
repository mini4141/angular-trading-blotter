import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { BlotterStore, RATE_HISTORY } from '@atb/data-access-ticks';
import { PanelComponent } from '@atb/shared-ui';

const W = 300;
const H = 80;

/** Ticks per second over the last minute. Loaded with @defer so it is not in the blotter's first render. */
@Component({
  selector: 'atb-rate-chart',
  imports: [PanelComponent, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<atb-panel title="Feed rate (ticks/s, 60 s)">
    <svg data-testid="rate-chart" [attr.viewBox]="'0 0 ' + w + ' ' + h" preserveAspectRatio="none" role="img" aria-label="ticks per second">
      <polyline [attr.points]="points()" fill="none" stroke="#58a6ff" stroke-width="1.5" />
    </svg>
    <p>peak {{ peak() | number }} · now {{ store.ticksPerSecond() | number }}</p>
  </atb-panel>`,
  styles: `svg { width: 100%; height: 80px; display: block; background: #0d1117; border-radius: 4px; } p { margin: 6px 0 0; font-size: 11px; color: #8d96a0; }`,
})
export class RateChartComponent {
  protected readonly store = inject(BlotterStore);
  protected readonly w = W;
  protected readonly h = H;
  protected readonly peak = computed(() => Math.max(0, ...this.store.rateHistory()));
  protected readonly points = computed(() => {
    const data = this.store.rateHistory();
    const max = Math.max(1, ...data) * 1.1;
    return data.map((v, i) => `${((i + RATE_HISTORY - data.length) / (RATE_HISTORY - 1)) * W},${H - (v / max) * H}`).join(' ');
  });
}
