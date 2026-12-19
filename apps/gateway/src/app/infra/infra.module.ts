import { Global, Inject, Logger, Module, OnApplicationShutdown } from '@nestjs/common';
import { Db, MongoClient } from 'mongodb';
import Redis from 'ioredis';
import { config } from './config';

export const MONGO_DB = Symbol('MONGO_DB');
export const REDIS = Symbol('REDIS');
export const REDIS_SUB = Symbol('REDIS_SUB');
const MONGO_CLIENT = Symbol('MONGO_CLIENT');

const redis = (name: string) =>
  new Redis(config.redisUrl, { connectionName: name, maxRetriesPerRequest: null, retryStrategy: (n) => Math.min(n * 200, 2000) });

@Global()
@Module({
  providers: [
    {
      provide: MONGO_CLIENT,
      useFactory: async () => {
        // Cosmos DB for MongoDB does not support retryable writes.
        const client = new MongoClient(config.mongoUrl, { retryWrites: false, serverSelectionTimeoutMS: 20000 });
        await client.connect();
        new Logger('Mongo').log({ msg: 'connected', db: config.mongoDb });
        return client;
      },
    },
    { provide: MONGO_DB, useFactory: (c: MongoClient): Db => c.db(config.mongoDb), inject: [MONGO_CLIENT] },
    { provide: REDIS, useFactory: () => redis('gateway') },
    { provide: REDIS_SUB, useFactory: () => redis('gateway-sub') },
  ],
  exports: [MONGO_DB, REDIS, REDIS_SUB],
})
export class InfraModule implements OnApplicationShutdown {
  constructor(
    @Inject(MONGO_CLIENT) private readonly mongo: MongoClient,
    @Inject(REDIS) private readonly redis: Redis,
    @Inject(REDIS_SUB) private readonly sub: Redis,
  ) {}
  async onApplicationShutdown() {
    this.sub.disconnect();
    this.redis.disconnect();
    await this.mongo.close();
  }
}
