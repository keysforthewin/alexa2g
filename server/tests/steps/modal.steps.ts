import { When, Then } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import type { CustomWorld } from '../support/world.js';
import { fakeModalSubmit } from '../support/discord-mock.js';

When(
  'the user submits the zoom modal with value {string}',
  async function (this: CustomWorld, value: string) {
    const modal = this.lastInteractionState?.modals[0];
    assert.ok(modal, 'No modal was shown to submit');
    const { interaction, state } = fakeModalSubmit(modal.customId, { 'zoom-value': value });
    if (this.editReplyDelay) state.editReplyDelay = this.editReplyDelay;
    this.lastInteractionState = state;
    await this.module.dispatch(interaction);
    await Promise.allSettled(state.pendingEdits);
  },
);

Then('a modal was shown with title {string}', function (this: CustomWorld, title: string) {
  const modals = this.lastInteractionState?.modals ?? [];
  assert.equal(modals.length, 1, `Expected 1 modal, got ${modals.length}`);
  assert.equal(modals[0]?.title, title);
});

Then(
  'the shown modal has a text input {string}',
  function (this: CustomWorld, inputId: string) {
    const modal = this.lastInteractionState?.modals[0];
    assert.ok(modal, 'No modal was captured');
    const inputs = modal.inputs.map((i) => i.customId);
    assert.ok(
      inputs.includes(inputId),
      `Expected input "${inputId}", got [${inputs.join(', ')}]`,
    );
  },
);

Then(
  'Midjourney.Custom was called with content containing {string}',
  function (this: CustomWorld, needle: string) {
    const call = this.mjClient.lastCustomCall();
    assert.ok(call, 'Midjourney.Custom was not called');
    assert.ok(
      typeof call.content === 'string' && call.content.includes(needle),
      `Expected content to contain "${needle}", got "${call.content ?? ''}"`,
    );
  },
);
