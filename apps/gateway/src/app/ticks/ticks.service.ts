import { Inject, Injectable, Logger, OnApplicationShutdown, OnModuleInit } from '@nestjs/common';
import Redis from 'ioredis';
import { Tick } from '@atb/models';
import { config } from '../infra/config';
import { REDIS_SUB } from '../infra/infra.module';
import { Conflator } from './conflator';
import { TicksGateway } from './ticks.gateway';

export interface TickStats {
  inPerSec: number;
  outPerSec: number;
  framesPerSec: number;
  clients: number;
  skipped: number;
}

/** Redis `ticks` channel -> conflation -> one delta frame per FRAME_MS on /ws/ticks. */
@Injectable()
export class TicksService implements OnModuleInit, OnApplicationShutdown {
  private readonly log = new Logger('TickRate');
  private readonly conflator = new Conflator();
  private timers: NodeJS.Timeout[] = [];
  private window = { in: 0, out: 0, frames: 0, started: Date.now() };
  stats: TickStats = { inPerSec: 0, outPerSec: 0, framesPerSec: 0, clients: 0, skipped: 0 };

  constructor(@Inject(REDIS_SUB) private readonly sub: Redis, private readonly gateway: TicksGateway) {}

  async onModuleInit() {
    // Subscribe again on every (re)connect: a subscriber that Redis drops (for example over its pub/sub
    // output buffer limit) comes back without its subscription otherwise.
    this.sub.on('ready', () => {
      this.sub.subscribe('ticks').catch((e) => this.log.error({ msg: 'subscribe failed', err: String(e) }));
    });
    this.sub.on('end', () => this.log.warn({ msg: 'redis subscriber disconnected' }));
    if (this.sub.status === 'ready') await this.sub.subscribe('ticks');
    this.sub.on('message', (_channel, msg: string) => {
      const ticks = JSON.parse(msg) as Tick[];
      this.window.in += ticks.length;
      this.conflator.add(ticks);
    });
    this.timers.push(setInterval(() => this.flush(), config.frameMs));
    this.timers.push(setInterval(() => this.report(), 5000));
  }

  private flush() {
    const frame = this.conflator.flush();
    if (!frame) return;
    this.window.out += frame.ticks.length;
    this.window.frames++;
    if (this.gateway.clientCount > 0) this.gateway.broadcast(JSON.stringify(frame));
  }

  private report() {
    const secs = (Date.now() - this.window.started) / 1000;
    this.stats = {
      inPerSec: Math.round(this.window.in / secs),
      outPerSec: Math.round(this.window.out / secs),
      framesPerSec: Math.round((this.window.frames / secs) * 10) / 10,
      clients: this.gateway.clientCount,
      skipped: this.gateway.skipped,
    };
    this.window = { in: 0, out: 0, frames: 0, started: Date.now() };
    this.log.log({ msg: 'tick-rate', ...this.stats });
  }

  onApplicationShutdown() {
    this.timers.forEach(clearInterval);
  }
}
