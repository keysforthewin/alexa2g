import { Midjourney } from 'midjourney';
import { getConfig } from './config.js';
import { connectStorage } from './storage.js';
import { connectDiscord } from './discord.js';
import { initMidjourney } from './midjourney.js';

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
await mjClient.Connect();

await initMidjourney({ discord, storage, mjClient });

console.log('Bot started.');
