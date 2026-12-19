import { Logger } from '@nestjs/common';
import { WebSocketGateway } from '@nestjs/websockets';
import { BroadcastGateway } from '../infra/broadcast';

@WebSocketGateway({ path: '/ws/orders' })
export class OrdersGateway extends BroadcastGateway {
  protected readonly log = new Logger('OrdersGateway');
}
