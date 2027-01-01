import mongoose from 'mongoose';
import type { LoginAttemptStore } from '../services/ports';

export class MongoLoginAttemptStore implements LoginAttemptStore {
  private indexPromise: Promise<string> | null = null;

  async record(windowEnd: number) {
    const db = mongoose.connection.db;
    if (!db) throw new Error('MongoDB is not connected');
    const attempts = db.collection<{ _id: string; count: number; expiresAt: Date }>('admin_login_attempts');
    this.indexPromise ??= attempts.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch((error) => {
      this.indexPromise = null;
      throw error;
    });
    await this.indexPromise;

    const result = await attempts.findOneAndUpdate(
      { _id: String(windowEnd) },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(windowEnd) } },
      { upsert: true, returnDocument: 'after' },
    );
    if (!result) throw new Error('Could not record admin login attempt');
    return result.count;
  }
}
