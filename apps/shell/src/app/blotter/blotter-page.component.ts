import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { interval } from 'rxjs';
import { batchTicks, BlotterStore, TickStream } from '@atb/data-access-ticks';
import { ButtonComponent, FilterInputComponent } from '@atb/shared-ui';
import { BlotterGridComponent } from './blotter-grid.component';
import { BlotterRow } from './blotter-row';
import { OrdersPanelComponent } from './orders-panel.component';
import { RateChartComponent } from './rate-chart.component';

@Component({
  selector: 'atb-blotter-page',
  imports: [RouterOutlet, BlotterGridComponent, OrdersPanelComponent, RateChartComponent, ButtonComponent, FilterInputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toolbar">
      <atb-filter-input label="Issuer" placeholder="e.g. Dunmore Bank" listId="issuers" [options]="store.issuers()" [value]="store.issuerFilter()" (valueChange)="store.setIssuerFilter($event)" />
      <atb-button variant="ghost" [pressed]="store.paused()" (click)="togglePause()">{{ store.paused() ? 'Resume feed' : 'Pause feed' }}</atb-button>
      <atb-button (click)="openTicket()">New order</atb-button>
    </div>
    <div class="layout">
      <section class="grid"><atb-blotter-grid (rowSelected)="openTicket($event)" /></section>
      <aside>
        <div class="ticket"><router-outlet /></div>
        @defer (on idle) {
          <atb-rate-chart />
        } @placeholder {
          <div class="placeholder">chart loading…</div>
        }
        <atb-orders-panel class="orders" />
      </aside>
    </div>
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100%; }
    .toolbar { display: flex; gap: 12px; align-items: center; padding: 8px 16px; }
    .layout { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 380px; gap: 12px; padding: 0 16px 16px; }
    .grid { min-height: 0; }
    aside { display: flex; flex-direction: column; gap: 12px; min-height: 0; }
    .ticket:empty { display: none; }
    .orders { flex: 1; min-height: 120px; }
    .placeholder { height: 120px; color: #8d96a0; }
  `,
})
export class BlotterPageComponent {
  protected readonly store = inject(BlotterStore);
  private readonly stream = inject(TickStream);
  private readonly router = inject(Router);

  constructor() {
    // Gateway frames (50 ms) -> 100 ms UI batches -> store. rxMethod ends both subscriptions when this page is destroyed.
    this.store.connect(this.stream.frames$.pipe(batchTicks(100)));
    this.store.connectClock(interval(1000));
  }

  togglePause() {
    const paused = !this.store.paused();
    this.store.setPaused(paused);
    this.stream.setEnabled(!paused);
  }

  openTicket(row?: BlotterRow) {
    this.router.navigate(['ticket'], { queryParams: row ? { isin: row.isin, price: row.ask } : {} });
  }
}
