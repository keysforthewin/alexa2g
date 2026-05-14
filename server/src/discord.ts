import { Client, Events, GatewayIntentBits, type ClientEvents, type SlashCommandBuilder } from 'discord.js';
import { REST } from '@discordjs/rest';
import { Routes } from 'discord-api-types/v10';
import type { AppConfig } from './types.js';

export interface DiscordBot {
  client: Client;
  registerSlashCommands(commands: SlashCommandBuilder[]): Promise<void>;
  destroy(): Promise<void>;
}

export async function connectDiscord(cfg: AppConfig['discord']): Promise<DiscordBot> {
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.GuildVoiceStates,
    ],
  });

  const rest = new REST({ version: '10' }).setToken(cfg.token);

  const ready = new Promise<void>((resolve) => {
    client.once(Events.ClientReady satisfies keyof ClientEvents, (c) => {
      console.log(`Logged in as ${c.user.tag}`);
      resolve();
    });
  });

  await client.login(cfg.token);
  await ready;

  return {
    client,
    async registerSlashCommands(commands) {
      await rest.put(Routes.applicationCommands(cfg.application_id), {
        body: commands.map((c) => c.toJSON()),
      });
      console.log(`Registered ${commands.length} slash command(s).`);
    },
    async destroy() {
      await client.destroy();
    },
  };
}
