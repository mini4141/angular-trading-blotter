import { Logger } from '@nestjs/common';
import { WebSocketGateway } from '@nestjs/websockets';
import { BroadcastGateway } from '../infra/broadcast';

@WebSocketGateway({ path: '/ws/ticks' })
export class TicksGateway extends BroadcastGateway {
  protected readonly log = new Logger('TicksGateway');
}
