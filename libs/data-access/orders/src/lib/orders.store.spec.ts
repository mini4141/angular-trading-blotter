import { TestBed } from '@angular/core/testing';
import { Order } from '@atb/models';
import { OrdersStore } from './orders.store';

const order = (status: Order['status']): Order => ({ _id: 'o1', isin: 'XS1', side: 'BUY', qty: 100, price: 99, status, ts: 1 });

describe('OrdersStore', () => {
  it('upserts orders by id, newest first', () => {
    const store = TestBed.inject(OrdersStore);
    store.upsert(order('NEW'));
    store.upsert(order('FILLED'));
    expect(store.orders()).toHaveLength(1);
    expect(store.byId('o1')()?.status).toBe('FILLED');
    expect(store.filledCount()).toBe(1);
  });
});
