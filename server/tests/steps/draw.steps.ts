import { Given, When, Then } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import type { CustomWorld } from '../support/world.js';
import type { MJResultLike } from '../../src/types.js';
import { fakeChatInputCommand } from '../support/discord-mock.js';
import type { ProgressFrame } from '../support/midjourney-mock.js';
import { buttonLabels, lastResponse, referencedImageUrls } from './assertions.js';

function standardImagineOptions(hash: string) {
  return [
    { label: 'U1', type: 2, style: 1, custom: `MJ::JOB::upsample::1::${hash}` },
    { label: 'U2', type: 2, style: 1, custom: `MJ::JOB::upsample::2::${hash}` },
    { label: 'U3', type: 2, style: 1, custom: `MJ::JOB::upsample::3::${hash}` },
    { label: 'U4', type: 2, style: 1, custom: `MJ::JOB::upsample::4::${hash}` },
    { label: '🔄', type: 2, style: 2, custom: `MJ::JOB::reroll::0::${hash}::SOLO` },
    { label: 'V1', type: 2, style: 2, custom: `MJ::JOB::variation::1::${hash}` },
    { label: 'V2', type: 2, style: 2, custom: `MJ::JOB::variation::2::${hash}` },
    { label: 'V3', type: 2, style: 2, custom: `MJ::JOB::variation::3::${hash}` },
    { label: 'V4', type: 2, style: 2, custom: `MJ::JOB::variation::4::${hash}` },
    { label: '❤️', type: 2, style: 2, custom: `MJ::JOB::favorite::0::${hash}` },
  ];
}

Given(
  "Midjourney's Imagine will return image {string} hash {string} id {string} with standard buttons",
  function (this: CustomWorld, uri: string, hash: string, id: string) {
    const result: MJResultLike = {
      uri,
      hash,
      id,
      flags: 64,
      content: 'mocked',
      options: standardImagineOptions(hash),
    };
    this.mjClient.enqueueImagineResult(result, takePendingProgress(this));
  },
);

Given("Midjourney's Imagine will return no image", function (this: CustomWorld) {
  this.mjClient.enqueueImagineNull(takePendingProgress(this));
});

Given(
  "Midjourney's Imagine will throw an error with message {string}",
  function (this: CustomWorld, message: string) {
    this.mjClient.enqueueImagineError(new Error(message), takePendingProgress(this));
  },
);

Given(
  "Midjourney's Imagine will emit progress {string} at {string} before finishing",
  function (this: CustomWorld, uri: string, percent: string) {
    if (!this.pendingProgress) this.pendingProgress = [];
    this.pendingProgress.push([uri, percent]);
  },
);

Given(
  'the bot delays {string} editReplies by {int} ms',
  function (this: CustomWorld, contentNeedle: string, ms: number) {
    this.editReplyDelay = (payload) => {
      if (typeof payload.content === 'string' && payload.content.includes(contentNeedle)) {
        return ms;
      }
      return 0;
    };
  },
);

function takePendingProgress(world: CustomWorld): ProgressFrame[] | undefined {
  const frames = world.pendingProgress;
  world.pendingProgress = undefined;
  return frames && frames.length > 0 ? frames : undefined;
}

When(
  'the user runs the slash command {string} with prompt {string}',
  async function (this: CustomWorld, slashName: string, prompt: string) {
    const name = slashName.replace(/^\//, '');
    const { interaction, state } = fakeChatInputCommand(name, { prompt });
    if (this.editReplyDelay) state.editReplyDelay = this.editReplyDelay;
    this.lastInteractionState = state;
    await this.module.dispatch(interaction);
    await Promise.allSettled(state.pendingEdits);
  },
);

Then('the bot deferred its reply', function (this: CustomWorld) {
  assert.ok(this.lastInteractionState?.deferred, 'Expected interaction.deferReply() to have been called');
});

Then(
  'the bot\'s last reply has content {string}',
  function (this: CustomWorld, expected: string) {
    const r = lastResponse(this.lastInteractionState);
    assert.equal(r.content, expected);
  },
);

Then(
  'the bot\'s last reply has file {string}',
  function (this: CustomWorld, expected: string) {
    const r = lastResponse(this.lastInteractionState);
    const urls = referencedImageUrls(r);
    assert.ok(
      urls.includes(expected),
      `Expected referenced image URLs to include "${expected}", got ${JSON.stringify(urls)}`,
    );
  },
);

Then(
  'the bot\'s last reply has a button labeled {string}',
  function (this: CustomWorld, label: string) {
    const labels = buttonLabels(this.lastInteractionState);
    assert.ok(
      labels.includes(label),
      `Expected button "${label}" in reply, got [${labels.join(', ')}]`,
    );
  },
);

Then(
  'the bot\'s last reply contains {string}',
  function (this: CustomWorld, needle: string) {
    const r = lastResponse(this.lastInteractionState);
    assert.ok(
      typeof r.content === 'string' && r.content.includes(needle),
      `Expected content to contain "${needle}", got "${r.content ?? ''}"`,
    );
  },
);
