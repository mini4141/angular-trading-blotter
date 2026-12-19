import { inject, Injectable, signal } from '@angular/core';
import { map, Observable, share } from 'rxjs';
import { Order, OrderEvent } from '@atb/models';
import { APP_CONFIG, reconnectingSocket, StreamStatus, wsUrl } from '@atb/data-access-ticks';

@Injectable({ providedIn: 'root' })
export class OrderStream {
  private readonly url = wsUrl(inject(APP_CONFIG).gatewayUrl, '/ws/orders');
  readonly status = signal<StreamStatus>('connecting');
  readonly orders$: Observable<Order> = reconnectingSocket<OrderEvent>(this.url, (s) => this.status.set(s)).pipe(
    map((e) => e.order),
    share(),
  );
}
