import { EventEmitter } from 'node:events';
import type {
  ButtonInteraction,
  ChatInputCommandInteraction,
  Client,
  Interaction,
  ModalBuilder,
  ModalSubmitInteraction,
  SlashCommandBuilder,
} from 'discord.js';
import type { DiscordBot } from '../../src/discord.js';

export interface ReplyPayload {
  content?: string;
  files?: unknown[];
  components?: unknown[];
  flags?: number;
}

export interface CapturedShownModal {
  customId: string;
  title: string;
  inputs: { customId: string; label: string }[];
}

export interface FakeInteractionState {
  replies: ReplyPayload[];
  editReplies: ReplyPayload[];
  deferred: boolean;
  replied: boolean;
  modals: CapturedShownModal[];
}

function makeBase(customId: string): {
  state: FakeInteractionState;
  methods: Record<string, unknown>;
} {
  const state: FakeInteractionState = {
    replies: [],
    editReplies: [],
    deferred: false,
    replied: false,
    modals: [],
  };
  const methods = {
    customId,
    get deferred() {
      return state.deferred;
    },
    get replied() {
      return state.replied;
    },
    isChatInputCommand: () => false,
    isButton: () => false,
    isModalSubmit: () => false,
    async deferReply(): Promise<void> {
      state.deferred = true;
    },
    async reply(payload: ReplyPayload): Promise<void> {
      state.replied = true;
      state.replies.push(payload);
    },
    async editReply(payload: ReplyPayload): Promise<void> {
      state.editReplies.push(payload);
    },
    async followUp(payload: ReplyPayload): Promise<void> {
      state.editReplies.push(payload);
    },
    async showModal(modal: ModalBuilder): Promise<void> {
      const json = modal.toJSON();
      const inputs: { customId: string; label: string }[] = [];
      for (const row of json.components ?? []) {
        const r = row as { components?: { custom_id?: string; label?: string }[] };
        for (const comp of r.components ?? []) {
          inputs.push({ customId: comp.custom_id ?? '', label: comp.label ?? '' });
        }
      }
      state.modals.push({ customId: json.custom_id, title: json.title, inputs });
    },
  };
  return { state, methods };
}

export interface FakeAttachment {
  url: string;
  name?: string;
  contentType?: string;
}

export interface FakeChatInputOptions {
  strings?: Record<string, string>;
  attachments?: Record<string, FakeAttachment>;
}

export function fakeChatInputCommand(
  commandName: string,
  options: Record<string, string> | FakeChatInputOptions = {},
): { interaction: ChatInputCommandInteraction; state: FakeInteractionState } {
  const { state, methods } = makeBase(`slash::${commandName}`);
  const normalized: FakeChatInputOptions = isFakeChatInputOptions(options)
    ? options
    : { strings: options };
  const strings = normalized.strings ?? {};
  const attachments = normalized.attachments ?? {};
  const obj = {
    ...methods,
    commandName,
    isChatInputCommand: () => true,
    options: {
      getString(name: string, required?: boolean): string | null {
        const v = strings[name];
        if (v === undefined && required === true) {
          throw new Error(`Missing required option "${name}"`);
        }
        return v ?? null;
      },
      getAttachment(name: string, required?: boolean): FakeAttachment | null {
        const v = attachments[name];
        if (v === undefined && required === true) {
          throw new Error(`Missing required attachment "${name}"`);
        }
        return v ?? null;
      },
    },
  };
  return { interaction: obj as unknown as ChatInputCommandInteraction, state };
}

function isFakeChatInputOptions(
  v: Record<string, string> | FakeChatInputOptions,
): v is FakeChatInputOptions {
  return (
    typeof v === 'object' &&
    v !== null &&
    ('strings' in v || 'attachments' in v) &&
    Object.values(v).every((x) => typeof x === 'object' || x === undefined)
  );
}

export function fakeButton(customId: string): {
  interaction: ButtonInteraction;
  state: FakeInteractionState;
} {
  const { state, methods } = makeBase(customId);
  const obj = { ...methods, isButton: () => true };
  return { interaction: obj as unknown as ButtonInteraction, state };
}

export function fakeModalSubmit(
  customId: string,
  fields: Record<string, string>,
): { interaction: ModalSubmitInteraction; state: FakeInteractionState } {
  const { state, methods } = makeBase(customId);
  const obj = {
    ...methods,
    isModalSubmit: () => true,
    fields: {
      getTextInputValue(name: string): string {
        const v = fields[name];
        if (v === undefined) throw new Error(`Missing field "${name}"`);
        return v;
      },
    },
  };
  return { interaction: obj as unknown as ModalSubmitInteraction, state };
}

export interface FakeDiscordBot extends DiscordBot {
  registeredCommands: SlashCommandBuilder[];
  fire(interaction: Interaction): void;
}

export function createFakeDiscordBot(): FakeDiscordBot {
  const emitter = new EventEmitter();
  const registered: SlashCommandBuilder[] = [];

  const client = emitter as unknown as Client;

  return {
    client,
    registeredCommands: registered,
    async registerSlashCommands(commands: SlashCommandBuilder[]): Promise<void> {
      registered.push(...commands);
    },
    async destroy(): Promise<void> {
      emitter.removeAllListeners();
    },
    fire(interaction: Interaction): void {
      emitter.emit('interactionCreate', interaction);
    },
  };
}
