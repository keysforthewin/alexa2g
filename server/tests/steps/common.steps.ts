import { Given, Then } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import type { CustomWorld } from '../support/world.js';
import type { MidjourneyRecord } from '../../src/types.js';

Given(
  'a midjourney record exists with hash {string} msg_id {string} flags {int} content {string}',
  async function (this: CustomWorld, hash: string, msgId: string, flags: number, content: string) {
    const col = this.storage.getCollection<MidjourneyRecord>('midjourney');
    await col.insertOne({
      url: `https://cdn.example/${hash}.png`,
      hash,
      msg_id: msgId,
      flags,
      content,
    });
  },
);

Then(
  'a midjourney record is stored with hash {string}',
  async function (this: CustomWorld, hash: string) {
    const col = this.storage.getCollection<MidjourneyRecord>('midjourney');
    const doc = await col.findOne({ hash });
    assert.ok(doc, `Expected a record with hash "${hash}" to exist, but none was found.`);
  },
);

Then('no midjourney record is stored', async function (this: CustomWorld) {
  const col = this.storage.getCollection<MidjourneyRecord>('midjourney');
  const count = await col.countDocuments();
  assert.equal(count, 0, `Expected no records, found ${count}.`);
});

Then(
  'the stored record with hash {string} has description {string}',
  async function (this: CustomWorld, hash: string, description: string) {
    const col = this.storage.getCollection<MidjourneyRecord>('midjourney');
    const doc = await col.findOne({ hash });
    assert.ok(doc, `No record with hash "${hash}"`);
    assert.equal(doc.description, description);
  },
);
