import { Events, type VoiceState } from 'discord.js';
import type { DiscordBot } from './discord.js';

export interface AntiIdleConfig {
  channels: string[];
}

export interface AntiIdleModule {
  handleVoiceStateUpdate(oldState: VoiceState, newState: VoiceState): Promise<void>;
}

export function initAntiIdle(deps: {
  discord: DiscordBot;
  config: AntiIdleConfig;
}): AntiIdleModule {
  const { discord, config } = deps;
  const channelSet = new Set(config.channels);

  async function handleVoiceStateUpdate(
    oldState: VoiceState,
    newState: VoiceState,
  ): Promise<void> {
    const fromChannel = oldState.channelId;
    if (!fromChannel || !channelSet.has(fromChannel)) return;
    const afkChannelId = newState.guild.afkChannelId;
    if (!afkChannelId) return;
    if (newState.channelId !== afkChannelId) return;

    try {
      await newState.setChannel(fromChannel, 'AntiIdle: returning user from AFK');
      const who = newState.member?.user.tag ?? newState.id;
      console.log(`AntiIdle: pulled ${who} back to ${fromChannel}`);
    } catch (err) {
      console.error('AntiIdle: failed to move user back:', err);
    }
  }

  discord.client.on(Events.VoiceStateUpdate, (oldState, newState) => {
    handleVoiceStateUpdate(oldState, newState).catch((err: unknown) => {
      console.error('AntiIdle handler crashed:', err);
    });
  });

  return { handleVoiceStateUpdate };
}
