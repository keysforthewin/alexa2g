import { Given, When, Then } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import type { CustomWorld } from '../support/world.js';
import type { MJResultLike } from '../../src/types.js';
import { fakeButton } from '../support/discord-mock.js';

Given(
  "Midjourney's Custom will return image {string} hash {string} id {string}",
  function (this: CustomWorld, uri: string, hash: string, id: string) {
    const result: MJResultLike = {
      uri,
      hash,
      id,
      flags: 64,
      content: 'mocked',
      options: [],
    };
    const frames = this.pendingProgress;
    this.pendingProgress = undefined;
    this.mjClient.enqueueCustomResult(
      result,
      frames && frames.length > 0 ? frames : undefined,
    );
  },
);

Given(
  "Midjourney's Custom will emit progress {string} at {string} before finishing",
  function (this: CustomWorld, uri: string, percent: string) {
    if (!this.pendingProgress) this.pendingProgress = [];
    this.pendingProgress.push([uri, percent]);
  },
);

When(
  'the user clicks the button {string}',
  async function (this: CustomWorld, customId: string) {
    const { interaction, state } = fakeButton(customId);
    if (this.editReplyDelay) state.editReplyDelay = this.editReplyDelay;
    this.lastInteractionState = state;
    await this.module.dispatch(interaction);
    await Promise.allSettled(state.pendingEdits);
  },
);

Then(
  'Midjourney.Custom was called with customId {string}',
  function (this: CustomWorld, customId: string) {
    const call = this.mjClient.lastCustomCall();
    assert.ok(call, 'Midjourney.Custom was not called');
    assert.equal(call.customId, customId);
  },
);

Then(
  'Midjourney.Custom was called with msgId {string} and flags {int}',
  function (this: CustomWorld, msgId: string, flags: number) {
    const call = this.mjClient.lastCustomCall();
    assert.ok(call, 'Midjourney.Custom was not called');
    assert.equal(call.msgId, msgId);
    assert.equal(call.flags, flags);
  },
);

Then('Midjourney.Custom was not called', function (this: CustomWorld) {
  const customCalls = this.mjClient.calls.filter((c) => c.method === 'Custom');
  assert.equal(customCalls.length, 0, `Expected no Custom calls, got ${customCalls.length}`);
});
