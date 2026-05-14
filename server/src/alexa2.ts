import { Midjourney } from 'midjourney';
import { getConfig } from './config.js';
import { connectStorage } from './storage.js';
import { connectDiscord } from './discord.js';
import { initMidjourney } from './midjourney.js';
import { initAntiIdle } from './antiidle.js';

const cfg = getConfig();
const storage = await connectStorage(cfg.storage);
const discord = await connectDiscord(cfg.discord);

const mjClient = new Midjourney({
  ServerId: cfg.midjourney.server,
  ChannelId: cfg.midjourney.channel,
  SalaiToken: cfg.midjourney.api_key,
  Debug: false,
  Ws: true,
});

try {
  await mjClient.Connect();
} catch (err) {
  console.error('Midjourney connection failed:', err);
  try {
    const channel = await discord.client.channels.fetch(cfg.midjourney.channel);
    if (channel?.isTextBased() && 'send' in channel) {
      await channel.send(
        "I can't connect to Midjourney — the user token (`midjourney.api_key` / SalaiToken) is most likely expired or revoked. Please renew it and restart the bot.",
      );
    }
  } catch (postErr) {
    console.error('Also failed to post the Midjourney outage notice to Discord:', postErr);
  }
  // Idle instead of exiting so docker's `unless-stopped` policy doesn't restart-loop and
  // spam the channel with the same notice every few seconds. Operator: stop the container,
  // refresh the SalaiToken, then start it again.
  await new Promise<never>(() => {});
}

await initMidjourney({ discord, storage, mjClient });

if (cfg.antiidle.channels.length > 0) {
  initAntiIdle({ discord, config: cfg.antiidle });
  console.log(`AntiIdle enabled on ${cfg.antiidle.channels.length} channel(s).`);
}

console.log('Bot started.');
