import { Test } from '@nestjs/testing';
import { MONGO_DB } from '../infra/infra.module';
import { OrdersGateway } from './orders.gateway';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  it('stores a new order and pushes it to WebSocket clients', async () => {
    const insertOne = jest.fn().mockResolvedValue({});
    const db = { collection: () => ({ insertOne, findOneAndUpdate: jest.fn().mockResolvedValue(null) }) };
    const gateway = { broadcast: jest.fn() };
    const mod = await Test.createTestingModule({
      providers: [OrdersService, { provide: MONGO_DB, useValue: db }, { provide: OrdersGateway, useValue: gateway }],
    }).compile();
    const svc = mod.get(OrdersService);

    const order = await svc.create({ isin: 'XS1000000000', side: 'BUY', qty: 100, price: 99.5 });

    expect(order.status).toBe('NEW');
    expect(insertOne).toHaveBeenCalledTimes(1);
    expect(JSON.parse(gateway.broadcast.mock.calls[0][0])).toMatchObject({ type: 'order', order: { isin: 'XS1000000000' } });
    svc.onApplicationShutdown();
  });
});
