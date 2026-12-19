import { computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, tap } from 'rxjs';
import { Order } from '@atb/models';

export const MAX_ORDERS = 100;

interface OrdersState {
  orders: Order[];
}

/** Orders as the WebSocket reports them, newest first. Shared by the shell and the federated order ticket. */
export const OrdersStore = signalStore(
  { providedIn: 'root' },
  withState<OrdersState>({ orders: [] }),
  withComputed(({ orders }) => ({
    filledCount: computed(() => orders().filter((o) => o.status === 'FILLED').length),
  })),
  withMethods((store) => {
    const upsert = (order: Order) =>
      patchState(store, (s) => ({ orders: [order, ...s.orders.filter((o) => o._id !== order._id)].slice(0, MAX_ORDERS) }));
    return {
      upsert,
      byId: (id: string) => computed(() => store.orders().find((o) => o._id === id)),
      connect: rxMethod<Order>(pipe(tap(upsert))),
    };
  }),
);
