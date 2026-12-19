import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Order } from '@atb/models';
import { OrdersApi, OrdersStore } from '@atb/data-access-orders';
import { RemoteEntryComponent } from './entry.component';

describe('Order ticket (TestBed)', () => {
  it('posts the order and confirms it from the orders store (WebSocket)', async () => {
    const order: Order = { _id: 'o1', isin: 'XS123', side: 'BUY', qty: 1_000_000, price: 101.25, status: 'NEW', ts: 1 };
    const create = jest.fn().mockReturnValue(of(order));
    TestBed.configureTestingModule({
      imports: [RemoteEntryComponent],
      providers: [provideExperimentalZonelessChangeDetection(), provideRouter([]), { provide: OrdersApi, useValue: { create } }],
    });
    const fixture = TestBed.createComponent(RemoteEntryComponent);
    fixture.componentRef.setInput('isin', 'XS123');
    fixture.componentRef.setInput('price', '101.25');
    await fixture.whenStable();

    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    expect(create).toHaveBeenCalledWith({ isin: 'XS123', side: 'BUY', qty: 1_000_000, price: 101.25 });

    TestBed.inject(OrdersStore).upsert({ ...order, status: 'FILLED' });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('XS123 @ 101.25: FILLED');
  });
});
