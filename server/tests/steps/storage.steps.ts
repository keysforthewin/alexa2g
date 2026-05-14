import { When, Then } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import type { CustomWorld } from '../support/world.js';
import type { MidjourneyRecord } from '../../src/types.js';

When(
  'a midjourney record is inserted with hash {string} msg_id {string} flags {int} content {string}',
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

When(
  'the midjourney collection is queried for hash {string}',
  async function (this: CustomWorld, hash: string) {
    const col = this.storage.getCollection<MidjourneyRecord>('midjourney');
    this.queriedRecord = await col.findOne({ hash });
  },
);

Then(
  'the midjourney record with hash {string} can be retrieved',
  async function (this: CustomWorld, hash: string) {
    const col = this.storage.getCollection<MidjourneyRecord>('midjourney');
    const doc = await col.findOne({ hash });
    assert.ok(doc, `No record retrieved for hash "${hash}"`);
    assert.equal(doc.hash, hash);
  },
);

Then('no record is returned', function (this: CustomWorld) {
  assert.equal(this.queriedRecord ?? null, null);
});
