import { BadRequestException, Inject, Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import { Db, ObjectId } from 'mongodb';
import { NewOrder, Order, OrderEvent } from '@atb/models';
import { config } from '../infra/config';
import { MONGO_DB } from '../infra/infra.module';
import { OrdersGateway } from './orders.gateway';

type OrderDoc = Omit<Order, '_id'> & { _id: ObjectId };

/** Stores orders and pushes every state change on /ws/orders. Fills are simulated (no routing, no risk checks). */
@Injectable()
export class OrdersService implements OnApplicationShutdown {
  private readonly log = new Logger(OrdersService.name);
  private readonly pendingFills = new Set<NodeJS.Timeout>();

  constructor(@Inject(MONGO_DB) private readonly db: Db, private readonly gateway: OrdersGateway) {}

  private get col() {
    return this.db.collection<OrderDoc>('orders');
  }

  async create(input: NewOrder): Promise<Order> {
    if (!input?.isin || !['BUY', 'SELL'].includes(input.side) || !(input.qty > 0) || !(input.price > 0)) {
      throw new BadRequestException('isin, side (BUY|SELL), qty > 0 and price > 0 are required');
    }
    const doc: OrderDoc = { _id: new ObjectId(), isin: input.isin, side: input.side, qty: input.qty, price: input.price, status: 'NEW', ts: Date.now() };
    await this.col.insertOne(doc);
    const order = this.toOrder(doc);
    this.log.log({ msg: 'order accepted', id: order._id, isin: order.isin, side: order.side, qty: order.qty });
    this.push(order);
    const t = setTimeout(() => this.fill(doc._id).catch((e) => this.log.error({ msg: 'fill failed', err: String(e) })), config.fillDelayMs);
    this.pendingFills.add(t);
    return order;
  }

  async recent(limit = 100): Promise<Order[]> {
    const docs = await this.col.find({}).sort({ ts: -1 }).limit(limit).toArray();
    return docs.map((d) => this.toOrder(d));
  }

  private async fill(id: ObjectId) {
    const doc = await this.col.findOneAndUpdate({ _id: id }, { $set: { status: 'FILLED', ts: Date.now() } }, { returnDocument: 'after' });
    if (doc) this.push(this.toOrder(doc));
  }

  private push(order: Order) {
    const event: OrderEvent = { type: 'order', order };
    this.gateway.broadcast(JSON.stringify(event));
  }

  private toOrder(d: OrderDoc): Order {
    return { ...d, _id: d._id.toHexString() };
  }

  onApplicationShutdown() {
    this.pendingFills.forEach(clearTimeout);
  }
}
