import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Db } from 'mongodb';
import { generateRows, Instrument } from '@atb/models';
import { MONGO_DB } from '../infra/infra.module';

@Injectable()
export class InstrumentsService implements OnApplicationBootstrap {
  private readonly log = new Logger(InstrumentsService.name);
  private cache?: Promise<Instrument[]>;

  constructor(@Inject(MONGO_DB) private readonly db: Db) {}

  private get col() {
    return this.db.collection<Instrument>('instruments');
  }

  /** Demos never start empty: seed on start-up when the collection is incomplete. */
  async onApplicationBootstrap() {
    await this.seed();
  }

  /** Idempotent: inserts only the rows that are missing (Cosmos DB charges RUs per write, so skip a full upsert). */
  async seed(): Promise<{ total: number; inserted: number }> {
    const rows = generateRows();
    const existing = await this.col.countDocuments();
    let inserted = 0;
    if (existing < rows.length) {
      const have = new Set((await this.col.find({}, { projection: { _id: 1 } }).toArray()).map((d) => d._id));
      const missing = rows.filter((r) => !have.has(r._id));
      for (let i = 0; i < missing.length; i += 1000) {
        const res = await this.col.insertMany(missing.slice(i, i + 1000), { ordered: false });
        inserted += res.insertedCount;
      }
      this.cache = undefined;
    }
    const total = await this.col.countDocuments();
    this.log.log({ msg: 'seed', total, inserted });
    return { total, inserted };
  }

  /** The universe is static during a session, so it is read from MongoDB once and shared by every request. */
  all(): Promise<Instrument[]> {
    this.cache ??= this.col.find({}).sort({ _id: 1 }).toArray().catch((e) => {
      this.cache = undefined;
      throw e;
    });
    return this.cache;
  }
}
