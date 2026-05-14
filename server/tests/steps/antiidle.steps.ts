import { Then, When } from '@cucumber/cucumber';
import { strict as assert } from 'node:assert';
import type { CustomWorld } from '../support/world.js';
import { fakeVoiceState } from '../support/discord-mock.js';

function parseChannel(token: string): string | null {
  return token === 'null' ? null : token;
}

When(
  'a voice state update fires with old channel {string}, new channel {string}, and guild AFK channel {string}',
  async function (
    this: CustomWorld,
    oldChannelToken: string,
    newChannelToken: string,
    afkToken: string,
  ) {
    const oldChannelId = parseChannel(oldChannelToken);
    const newChannelId = parseChannel(newChannelToken);
    const afkChannelId = parseChannel(afkToken);

    const oldFake = fakeVoiceState({ channelId: oldChannelId, afkChannelId });
    const newFake = fakeVoiceState({ channelId: newChannelId, afkChannelId });

    await this.antiidle.handleVoiceStateUpdate(oldFake.voiceState, newFake.voiceState);
    this.lastVoiceMoves = newFake.moves;
  },
);

Then('the bot moves the user to {string}', function (this: CustomWorld, channelId: string) {
  const moves = this.lastVoiceMoves ?? [];
  assert.equal(moves.length, 1, `Expected exactly one move, got ${moves.length}`);
  assert.equal(moves[0]?.channelId, channelId);
});

Then('the bot does not move the user', function (this: CustomWorld) {
  const moves = this.lastVoiceMoves ?? [];
  assert.equal(moves.length, 0, `Expected no moves, got ${moves.length}`);
});
