import { Logger } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { WebSocket } from 'ws';

/** Slow consumers are skipped rather than buffered without bound. */
const MAX_BUFFERED = 4 * 1024 * 1024;

/** Base for the push-only WebSocket gateways: tracks clients and sends one serialised payload to all of them. */
export abstract class BroadcastGateway implements OnGatewayConnection, OnGatewayDisconnect {
  protected readonly clients = new Set<WebSocket>();
  protected abstract readonly log: Logger;
  skipped = 0;

  handleConnection(client: WebSocket) {
    this.clients.add(client);
    this.log.log({ msg: 'client connected', clients: this.clients.size });
  }

  handleDisconnect(client: WebSocket) {
    this.clients.delete(client);
    this.log.log({ msg: 'client disconnected', clients: this.clients.size });
  }

  get clientCount() {
    return this.clients.size;
  }

  broadcast(payload: string) {
    for (const c of this.clients) {
      if (c.readyState !== WebSocket.OPEN) continue;
      if (c.bufferedAmount > MAX_BUFFERED) {
        this.skipped++;
        continue;
      }
      c.send(payload);
    }
  }
}
