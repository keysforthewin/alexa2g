import { MongoClient, type Collection, type Db, type Document } from 'mongodb';
import type { AppConfig } from './types.js';

export interface Storage {
  getCollection<T extends Document = Document>(name: string): Collection<T>;
  close(): Promise<void>;
}

export async function connectStorage(cfg: AppConfig['storage']): Promise<Storage> {
  const client = await MongoClient.connect(cfg.url);
  const db: Db = client.db(cfg.db_name);

  return {
    getCollection<T extends Document = Document>(name: string): Collection<T> {
      return db.collection<T>(name);
    },
    async close(): Promise<void> {
      await client.close();
    },
  };
}
