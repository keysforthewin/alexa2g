import { When, Then } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import type { CustomWorld } from '../support/world.js';
import { fakeChatInputCommand, type FakeAttachment } from '../support/discord-mock.js';
import { lastResponse } from './assertions.js';

function name(slash: string): string {
  return slash.replace(/^\//, '');
}

When(
  'the user runs the slash command {string} with no options',
  async function (this: CustomWorld, slashName: string) {
    const { interaction, state } = fakeChatInputCommand(name(slashName), {});
    this.lastInteractionState = state;
    await this.module.dispatch(interaction);
  },
);

When(
  'the user runs the slash command {string} with image_url {string}',
  async function (this: CustomWorld, slashName: string, url: string) {
    const { interaction, state } = fakeChatInputCommand(name(slashName), {
      strings: { image_url: url },
    });
    this.lastInteractionState = state;
    await this.module.dispatch(interaction);
  },
);

When(
  'the user runs the slash command {string} with attachment {string} url {string}',
  async function (this: CustomWorld, slashName: string, optName: string, url: string) {
    const attachments: Record<string, FakeAttachment> = { [optName]: { url } };
    const { interaction, state } = fakeChatInputCommand(name(slashName), { attachments });
    this.lastInteractionState = state;
    await this.module.dispatch(interaction);
  },
);

When(
  'the user runs the slash command {string} with image_url {string} and attachment {string} url {string}',
  async function (
    this: CustomWorld,
    slashName: string,
    imgUrl: string,
    optName: string,
    url: string,
  ) {
    const { interaction, state } = fakeChatInputCommand(name(slashName), {
      strings: { image_url: imgUrl },
      attachments: { [optName]: { url } },
    });
    this.lastInteractionState = state;
    await this.module.dispatch(interaction);
  },
);

When(
  'the user runs the slash command {string} with target_url {string} and source_url {string}',
  async function (this: CustomWorld, slashName: string, target: string, source: string) {
    const { interaction, state } = fakeChatInputCommand(name(slashName), {
      strings: { target_url: target, source_url: source },
    });
    this.lastInteractionState = state;
    await this.module.dispatch(interaction);
  },
);

When(
  'the user runs the slash command {string} with target_url {string}',
  async function (this: CustomWorld, slashName: string, target: string) {
    const { interaction, state } = fakeChatInputCommand(name(slashName), {
      strings: { target_url: target },
    });
    this.lastInteractionState = state;
    await this.module.dispatch(interaction);
  },
);

When(
  'the user runs the slash command {string} with source_url {string}',
  async function (this: CustomWorld, slashName: string, source: string) {
    const { interaction, state } = fakeChatInputCommand(name(slashName), {
      strings: { source_url: source },
    });
    this.lastInteractionState = state;
    await this.module.dispatch(interaction);
  },
);

When(
  'the user runs the slash command {string} with attachment {string} url {string} and attachment {string} url {string}',
  async function (
    this: CustomWorld,
    slashName: string,
    nameA: string,
    urlA: string,
    nameB: string,
    urlB: string,
  ) {
    const { interaction, state } = fakeChatInputCommand(name(slashName), {
      attachments: { [nameA]: { url: urlA }, [nameB]: { url: urlB } },
    });
    this.lastInteractionState = state;
    await this.module.dispatch(interaction);
  },
);

Then('the bot\'s last reply uses ephemeral flag', function (this: CustomWorld) {
  const last = lastResponse(this.lastInteractionState);
  const withFlags = last as { flags?: number };
  assert.equal(withFlags.flags, 64, `Expected ephemeral flag 64, got ${String(withFlags.flags)}`);
});
