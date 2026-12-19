import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { NewOrder, Order } from '@atb/models';
import { APP_CONFIG } from '@atb/data-access-ticks';

@Injectable({ providedIn: 'root' })
export class OrdersApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(APP_CONFIG).gatewayUrl;

  create(order: NewOrder): Observable<Order> {
    return this.http.post<Order>(`${this.base}/orders`, order);
  }

  recent(): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.base}/orders`);
  }
}
