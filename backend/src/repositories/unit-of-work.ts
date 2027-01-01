import mongoose, { type ClientSession } from 'mongoose';
import type { Transaction, UnitOfWork } from '../services/ports';

export const sessionOf = (transaction: Transaction) => transaction as ClientSession;

export class MongoUnitOfWork implements UnitOfWork {
  async run(work: (transaction: Transaction) => Promise<void>) {
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(() => work(session));
    } finally {
      await session.endSession();
    }
  }
}
