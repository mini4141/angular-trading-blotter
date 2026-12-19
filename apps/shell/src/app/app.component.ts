import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { mergeMap } from 'rxjs';
import { BlotterStore, TickStream } from '@atb/data-access-ticks';
import { OrdersApi, OrdersStore, OrderStream } from '@atb/data-access-orders';

@Component({
  selector: 'atb-root',
  imports: [RouterOutlet, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <h1>Trading Blotter</h1>
      <dl>
        <div><dt>Feed</dt><dd data-testid="feed-status" [class]="ticks.status()">{{ store.paused() ? 'paused' : ticks.status() }}</dd></div>
        <div><dt>Ticks/s</dt><dd data-testid="tick-rate">{{ store.ticksPerSecond() | number }}</dd></div>
        <div><dt>Total</dt><dd>{{ store.totalTicks() | number }}</dd></div>
        <div><dt>Rows</dt><dd data-testid="row-count">{{ store.rowCount() | number }}</dd></div>
        <div><dt>Orders</dt><dd [class]="orderStream.status()">{{ orders.orders().length }}</dd></div>
      </dl>
    </header>
    <main><router-outlet /></main>
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100vh; }
    header { display: flex; align-items: center; justify-content: space-between; padding: 8px 16px; border-bottom: 1px solid #30363d; background: #010409; }
    h1 { margin: 0; font-size: 15px; font-weight: 600; }
    dl { display: flex; gap: 20px; margin: 0; }
    dl div { display: flex; gap: 6px; align-items: baseline; font-size: 12px; }
    dt { color: #8d96a0; } dd { margin: 0; font-variant-numeric: tabular-nums; font-weight: 600; }
    dd.open { color: #3fb950; } dd.reconnecting, dd.connecting { color: #d29922; }
    main { flex: 1; min-height: 0; }
  `,
})
export class AppComponent {
  protected readonly store = inject(BlotterStore);
  protected readonly ticks = inject(TickStream);
  protected readonly orders = inject(OrdersStore);
  protected readonly orderStream = inject(OrderStream);

  constructor() {
    // Order history first, then live updates. Both subscriptions belong to the store (rxMethod) and this injector.
    this.orders.connect(inject(OrdersApi).recent().pipe(mergeMap((list) => [...list].reverse())));
    this.orders.connect(this.orderStream.orders$);
  }
}
