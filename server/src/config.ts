import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AppConfig } from './types.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..');
const envFile = process.env.NODE_ENV === 'production' ? '.env.prod' : '.env';
dotenv.config({ path: path.join(repoRoot, envFile) });

function req(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing required env var: ${name}`);
  return v;
}

export function getConfig(): AppConfig {
  return {
    discord: {
      token: req('DISCORD_TOKEN'),
      application_id: req('DISCORD_APPLICATION_ID'),
    },
    midjourney: {
      api_key: req('MIDJOURNEY_API_KEY'),
      server: req('MIDJOURNEY_SERVER'),
      channel: req('MIDJOURNEY_CHANNEL'),
    },
    storage: {
      url: req('STORAGE_URL'),
      db_name: req('STORAGE_DB_NAME'),
    },
    antiidle: {
      channels: (process.env.ANTIIDLE_CHANNELS ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0),
    },
  };
}
