import type { MJOptions } from 'midjourney';

export interface AppConfig {
  discord: { token: string; application_id: string };
  midjourney: { api_key: string; server: string; channel: string };
  storage: { url: string; db_name: string };
  antiidle: { channels: string[] };
}

export interface MidjourneyRecord {
  description?: string;
  url: string;
  hash: string;
  flags: number;
  msg_id: string;
  content: string;
}

export interface MJResultLike {
  uri: string;
  hash?: string;
  flags: number;
  id?: string;
  content: string;
  options?: MJOptions[];
}

export interface MJDescribeLike {
  id: string;
  flags: number;
  uri: string;
  proxy_url?: string;
  options: MJOptions[];
  descriptions: string[];
}

export interface MJShortenLike {
  description: string;
  id: string;
  flags: number;
  options: MJOptions[];
  prompts: string[];
}

export interface MJInfoLike {
  subscription: string;
  jobMode: string;
  visibilityMode: string;
  fastTimeRemaining: string;
  lifetimeUsage: string;
  relaxedUsage: string;
  queuedJobsFast: string;
  queuedJobsRelax: string;
  runningJobs: string;
}

export interface MJSettingsLike {
  content: string;
  id: string;
  flags: number;
  options: MJOptions[];
}

export type ProgressHandler = (uri: string, progress: string) => void;

export interface MidjourneyClient {
  Imagine(prompt: string, loading?: ProgressHandler): Promise<MJResultLike | null>;
  Custom(opts: {
    msgId: string;
    customId: string;
    flags: number;
    content?: string;
    loading?: ProgressHandler;
  }): Promise<MJResultLike | null>;
  Describe(imgUri: string): Promise<MJDescribeLike | null>;
  Shorten(prompt: string): Promise<MJShortenLike | null>;
  Info(): Promise<MJInfoLike | null>;
  Settings(): Promise<MJSettingsLike | null>;
  Reset(): Promise<void>;
  Fast(): Promise<null>;
  Relax(): Promise<null>;
  SwitchRemix(): Promise<string | null>;
  FaceSwap(target: string, source: string): Promise<MJDescribeLike | null>;
}
