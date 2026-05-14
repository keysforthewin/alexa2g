import { setWorldConstructor, World, type IWorldOptions, BeforeAll, AfterAll, Before, After } from '@cucumber/cucumber';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectStorage, type Storage } from '../../src/storage.js';
import { initMidjourney, type MidjourneyModule } from '../../src/midjourney.js';
import { MockMidjourneyClient } from './midjourney-mock.js';
import { createFakeDiscordBot, type FakeDiscordBot, type FakeInteractionState } from './discord-mock.js';
import type { MidjourneyRecord } from '../../src/types.js';

let mongoServer: MongoMemoryServer | undefined;

BeforeAll({ timeout: 60_000 }, async function () {
  mongoServer = await MongoMemoryServer.create();
});

AfterAll(async function () {
  if (mongoServer) await mongoServer.stop();
});

export class CustomWorld extends World {
  storage!: Storage;
  discord!: FakeDiscordBot;
  mjClient!: MockMidjourneyClient;
  module!: MidjourneyModule;
  lastInteractionState?: FakeInteractionState;
  lastShownModalId?: string;
  queriedRecord?: MidjourneyRecord | null;

  constructor(options: IWorldOptions) {
    super(options);
  }

  async boot(): Promise<void> {
    if (!mongoServer) throw new Error('MongoMemoryServer not started');
    const uri = mongoServer.getUri();
    this.storage = await connectStorage({ url: uri, db_name: 'alexa2-test' });
    this.discord = createFakeDiscordBot();
    this.mjClient = new MockMidjourneyClient();
    this.module = await initMidjourney({
      discord: this.discord,
      storage: this.storage,
      mjClient: this.mjClient,
    });
  }

  async cleanup(): Promise<void> {
    if (this.storage) {
      const records = this.storage.getCollection<MidjourneyRecord>('midjourney');
      await records.deleteMany({});
      await this.storage.close();
    }
    if (this.discord) await this.discord.destroy();
  }
}

setWorldConstructor(CustomWorld);

Before(async function (this: CustomWorld) {
  await this.boot();
});

After(async function (this: CustomWorld) {
  await this.cleanup();
});
