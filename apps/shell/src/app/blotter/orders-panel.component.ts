import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { OrdersStore } from '@atb/data-access-orders';
import { PanelComponent, PriceCellComponent } from '@atb/shared-ui';

@Component({
  selector: 'atb-orders-panel',
  imports: [PanelComponent, PriceCellComponent, DatePipe, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<atb-panel title="Orders">
    <table data-testid="orders-table">
      <thead><tr><th>Time</th><th>ISIN</th><th>Side</th><th class="num">Qty</th><th class="num">Price</th><th>Status</th></tr></thead>
      <tbody>
        @for (o of orders.orders(); track o._id) {
          <tr [attr.data-order-id]="o._id">
            <td>{{ o.ts | date: 'HH:mm:ss' }}</td><td>{{ o.isin }}</td><td [class]="o.side">{{ o.side }}</td>
            <td class="num">{{ o.qty | number }}</td><td class="num"><atb-price-cell [value]="o.price" /></td>
            <td [class]="o.status" data-testid="order-status">{{ o.status }}</td>
          </tr>
        } @empty {
          <tr><td colspan="6" class="empty">No orders yet: click a row to open the order ticket.</td></tr>
        }
      </tbody>
    </table>
  </atb-panel>`,
  styles: `
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { text-align: left; color: #8d96a0; font-weight: 500; padding: 4px; border-bottom: 1px solid #30363d; }
    td { padding: 4px; border-bottom: 1px solid #21262d; white-space: nowrap; }
    .num { text-align: right; } .BUY { color: #3fb950; } .SELL { color: #f85149; } .FILLED { color: #58a6ff; }
    .empty { color: #8d96a0; text-align: center; padding: 16px; }
  `,
})
export class OrdersPanelComponent {
  protected readonly orders = inject(OrdersStore);
}
