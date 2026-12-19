import { Controller, Get, Inject } from '@nestjs/common';
import { Db } from 'mongodb';
import Redis from 'ioredis';
import { MONGO_DB, REDIS } from './infra/infra.module';

@Controller()
export class HealthController {
  constructor(@Inject(MONGO_DB) private readonly db: Db, @Inject(REDIS) private readonly redis: Redis) {}

  @Get('healthz')
  async health() {
    await this.db.command({ ping: 1 });
    await this.redis.ping();
    return { status: 'ok' };
  }
}
