import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  Events,
  ModalBuilder,
  SlashCommandBuilder,
  TextInputBuilder,
  TextInputStyle,
  type Attachment,
  type ButtonInteraction,
  type ChatInputCommandInteraction,
  type Interaction,
  type ModalSubmitInteraction,
} from 'discord.js';
import type { MJOptions } from 'midjourney';
import type { DiscordBot } from './discord.js';
import type { Storage } from './storage.js';
import type {
  MidjourneyClient,
  MidjourneyRecord,
  MJDescribeLike,
  MJInfoLike,
  MJResultLike,
  MJSettingsLike,
  MJShortenLike,
} from './types.js';

function shortPrompt(p: string): string {
  return p.length > 40 ? `${p.slice(0, 40)}…` : p;
}

function shortUri(uri: string): string {
  try {
    return new URL(uri).pathname.split('/').pop() ?? uri;
  } catch {
    return uri;
  }
}

function correlationId(): string {
  return Math.random().toString(36).slice(2, 8);
}

const VARIATION_COMMANDS = new Set([
  'low_variation',
  'high_variation',
  'pan_right',
  'pan_left',
  'pan_up',
  'pan_down',
]);

const HIDDEN_BUTTON_LABELS = new Set(['❤️', 'Vary (Region)']);

interface ZoomOperation {
  buttonId: string;
  msgId: string;
  hash: string;
  flags: number;
  content: string;
}

export interface MidjourneyModule {
  drawCommand: SlashCommandBuilder;
  dispatch(interaction: Interaction): Promise<void>;
}

export async function initMidjourney(deps: {
  discord: DiscordBot;
  storage: Storage;
  mjClient: MidjourneyClient;
}): Promise<MidjourneyModule> {
  const { discord, storage, mjClient } = deps;
  const collection = storage.getCollection<MidjourneyRecord>('midjourney');
  const pendingZoom = new Map<string, ZoomOperation>();

  const drawCommand = buildDrawCommand();
  const describeCommand = buildDescribeCommand();
  const shortenCommand = buildShortenCommand();
  const infoCommand = buildSimpleCommand('info', 'Show your Midjourney account info');
  const settingsCommand = buildSimpleCommand('settings', 'Show your Midjourney settings');
  const resetCommand = buildSimpleCommand('reset', 'Reset your Midjourney settings to defaults');
  const fastCommand = buildSimpleCommand('fast', 'Switch Midjourney to Fast mode');
  const relaxCommand = buildSimpleCommand('relax', 'Switch Midjourney to Relax mode');
  const remixCommand = buildSimpleCommand('remix', 'Toggle Midjourney remix mode');
  const faceSwapCommand = buildFaceSwapCommand();

  await discord.registerSlashCommands([
    drawCommand,
    describeCommand,
    shortenCommand,
    infoCommand,
    settingsCommand,
    resetCommand,
    fastCommand,
    relaxCommand,
    remixCommand,
    faceSwapCommand,
  ]);

  async function handleDraw(interaction: ChatInputCommandInteraction): Promise<void> {
    const prompt = interaction.options.getString('prompt', true);
    const tag = `[draw ${correlationId()} "${shortPrompt(prompt)}"]`;
    const t0 = Date.now();
    const at = (): string => `${tag} t+${Date.now() - t0}ms`;
    console.log(`${at()} start`);

    if (!interaction.deferred && !interaction.replied) await interaction.deferReply();
    console.log(`${at()} deferReply done`);

    // discord.js routes every `editReply({files: [url]})` through `resolveFile`
    // → `fetch(url)` → REST queue. Two such edits in flight race on whichever
    // fetch resolves first, not on call order — so a late-arriving progress
    // edit can clobber the final reply with an already-invalidated CDN URL
    // (whose 404 body becomes the uploaded "image"). Track each progress
    // promise and settle them before issuing the final/terminal edit.
    const pendingProgressEdits: Promise<unknown>[] = [];
    let lastProgressAt = t0;

    let result: MJResultLike | null;
    try {
      result = await mjClient.Imagine(prompt, (uri, progress) => {
        const now = Date.now();
        const gap = now - lastProgressAt;
        lastProgressAt = now;
        console.log(`${at()} recv progress ${progress} (gap +${gap}ms) uri=${shortUri(uri)}`);
        const editStart = now;
        pendingProgressEdits.push(
          interaction
            .editReply({
              content: `${prompt} (in progress ${progress})`,
              files: [uri],
            })
            .then(
              () => {
                console.log(`${at()} sent progress ${progress} (took ${Date.now() - editStart}ms)`);
              },
              (err: unknown) => {
                console.error(
                  `${at()} progress ${progress} edit failed (took ${Date.now() - editStart}ms):`,
                  err,
                );
              },
            ),
        );
      });
    } catch (err) {
      console.error(`${at()} Imagine threw:`, err);
      await Promise.allSettled(pendingProgressEdits);
      console.log(`${at()} pending progress edits settled, sending error reply`);
      await interaction.editReply({ content: `Midjourney error: ${describeError(err)}` });
      console.log(`${at()} error reply done`);
      return;
    }

    if (!result) {
      console.warn(`${at()} Imagine returned null`);
      await Promise.allSettled(pendingProgressEdits);
      console.log(`${at()} pending progress edits settled, sending no-image reply`);
      await interaction.editReply({ content: 'Midjourney returned no image.' });
      console.log(`${at()} no-image reply done`);
      return;
    }

    console.log(
      `${at()} Imagine resolved uri=${shortUri(result.uri)} hash=${result.hash ?? '?'}`,
    );

    await persist(result, prompt);
    console.log(
      `${at()} persisted; awaiting ${pendingProgressEdits.length} in-flight progress edit(s)`,
    );

    const settleStart = Date.now();
    await Promise.allSettled(pendingProgressEdits);
    console.log(`${at()} progress edits settled (took ${Date.now() - settleStart}ms)`);

    const finalStart = Date.now();
    // Embed the image by URL instead of `files: [result.uri]` to skip the
    // download-and-reupload round-trip through the bot. For multi-MB finals
    // that round-trip was adding ~30s on top of Midjourney's own time. The
    // tradeoff: Discord's media proxy resolves the URL at display time, so
    // the image stops rendering once the source signed URL expires (~24h)
    // — sufficient for instant-use Midjourney workflows.
    await interaction.editReply({
      content: `**${prompt}**`,
      embeds: [{ image: { url: result.uri } }],
      components: buildRows(result.options ?? [], { keepAll: true }),
    });
    console.log(
      `${at()} final edit done (took ${Date.now() - finalStart}ms) — total ${Date.now() - t0}ms`,
    );
  }

  async function handleDescribe(interaction: ChatInputCommandInteraction): Promise<void> {
    const uri = pickImageUri(interaction, 'image_url', 'image');
    if (!uri) {
      await interaction.reply({
        content: 'Provide either an image_url or image attachment.',
        flags: 64,
      });
      return;
    }
    if (!interaction.deferred && !interaction.replied) await interaction.deferReply();

    let result: MJDescribeLike | null;
    try {
      result = await mjClient.Describe(uri);
    } catch (err) {
      await interaction.editReply({ content: `Midjourney error: ${describeError(err)}` });
      return;
    }
    if (!result) {
      await interaction.editReply({ content: 'Midjourney returned no description.' });
      return;
    }
    await interaction.editReply({ content: formatDescriptions(result.descriptions) });
  }

  async function handleShorten(interaction: ChatInputCommandInteraction): Promise<void> {
    const prompt = interaction.options.getString('prompt', true);
    if (!interaction.deferred && !interaction.replied) await interaction.deferReply();

    let result: MJShortenLike | null;
    try {
      result = await mjClient.Shorten(prompt);
    } catch (err) {
      await interaction.editReply({ content: `Midjourney error: ${describeError(err)}` });
      return;
    }
    if (!result) {
      await interaction.editReply({ content: 'Midjourney returned no shorten result.' });
      return;
    }
    await interaction.editReply({ content: formatShorten(result) });
  }

  async function handleInfo(interaction: ChatInputCommandInteraction): Promise<void> {
    if (!interaction.deferred && !interaction.replied) await interaction.deferReply();

    let result: MJInfoLike | null;
    try {
      result = await mjClient.Info();
    } catch (err) {
      await interaction.editReply({ content: `Midjourney error: ${describeError(err)}` });
      return;
    }
    if (!result) {
      await interaction.editReply({ content: 'Midjourney returned no info.' });
      return;
    }
    await interaction.editReply({ content: formatInfo(result) });
  }

  async function handleSettings(interaction: ChatInputCommandInteraction): Promise<void> {
    if (!interaction.deferred && !interaction.replied) await interaction.deferReply();

    let result: MJSettingsLike | null;
    try {
      result = await mjClient.Settings();
    } catch (err) {
      await interaction.editReply({ content: `Midjourney error: ${describeError(err)}` });
      return;
    }
    if (!result) {
      await interaction.editReply({ content: 'Midjourney returned no settings.' });
      return;
    }
    await interaction.editReply({ content: result.content || '(empty settings)' });
  }

  async function handleReset(interaction: ChatInputCommandInteraction): Promise<void> {
    if (!interaction.deferred && !interaction.replied) await interaction.deferReply();
    try {
      await mjClient.Reset();
    } catch (err) {
      await interaction.editReply({ content: `Midjourney error: ${describeError(err)}` });
      return;
    }
    await interaction.editReply({ content: 'Midjourney settings reset.' });
  }

  async function handleFast(interaction: ChatInputCommandInteraction): Promise<void> {
    if (!interaction.deferred && !interaction.replied) await interaction.deferReply();
    try {
      await mjClient.Fast();
    } catch (err) {
      await interaction.editReply({ content: `Midjourney error: ${describeError(err)}` });
      return;
    }
    await interaction.editReply({ content: 'Switched to fast mode.' });
  }

  async function handleRelax(interaction: ChatInputCommandInteraction): Promise<void> {
    if (!interaction.deferred && !interaction.replied) await interaction.deferReply();
    try {
      await mjClient.Relax();
    } catch (err) {
      await interaction.editReply({ content: `Midjourney error: ${describeError(err)}` });
      return;
    }
    await interaction.editReply({ content: 'Switched to relax mode.' });
  }

  async function handleRemix(interaction: ChatInputCommandInteraction): Promise<void> {
    if (!interaction.deferred && !interaction.replied) await interaction.deferReply();
    let result: string | null;
    try {
      result = await mjClient.SwitchRemix();
    } catch (err) {
      await interaction.editReply({ content: `Midjourney error: ${describeError(err)}` });
      return;
    }
    if (result === null) {
      await interaction.editReply({ content: 'Midjourney returned no remix state.' });
      return;
    }
    await interaction.editReply({ content: result });
  }

  async function handleFaceSwap(interaction: ChatInputCommandInteraction): Promise<void> {
    const target = pickImageUri(interaction, 'target_url', 'target');
    const source = pickImageUri(interaction, 'source_url', 'source');
    if (!target) {
      await interaction.reply({
        content: 'Provide either target_url or target attachment.',
        flags: 64,
      });
      return;
    }
    if (!source) {
      await interaction.reply({
        content: 'Provide either source_url or source attachment.',
        flags: 64,
      });
      return;
    }
    if (!interaction.deferred && !interaction.replied) await interaction.deferReply();

    let result: MJDescribeLike | null;
    try {
      result = await mjClient.FaceSwap(target, source);
    } catch (err) {
      await interaction.editReply({ content: `Midjourney error: ${describeError(err)}` });
      return;
    }
    if (!result) {
      await interaction.editReply({ content: 'Midjourney returned no image.' });
      return;
    }
    await interaction.editReply({ content: result.uri, files: [result.uri] });
  }

  async function handleButton(interaction: ButtonInteraction): Promise<void> {
    const buttonId = interaction.customId;
    if (!buttonId.startsWith('MJ:')) return;

    const parts = buttonId.split('::');
    const verb = parts[1];
    const cmd = parts[2];

    if (verb === 'CustomZoom') {
      const hash = parts[2];
      if (!hash) {
        await replyMissing(interaction);
        return;
      }
      const record = await collection.findOne({ hash });
      if (!record) {
        await replyMissing(interaction);
        return;
      }
      const modalId = `zoom-modal-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      pendingZoom.set(modalId, {
        buttonId,
        msgId: record.msg_id,
        hash: record.hash,
        flags: record.flags,
        content: record.content,
      });
      const modal = new ModalBuilder().setCustomId(modalId).setTitle('Zoom');
      const input = new TextInputBuilder()
        .setCustomId('zoom-value')
        .setLabel('Enter zoom value (e.g., 1.5, 2.0)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter a value between 1 and 2')
        .setMinLength(1)
        .setMaxLength(5)
        .setRequired(true);
      modal.addComponents(
        new ActionRowBuilder<TextInputBuilder>().addComponents(input),
      );
      await interaction.showModal(modal);
      return;
    }

    const hash = parts[4];
    if (!hash) {
      await replyMissing(interaction);
      return;
    }
    const record = await collection.findOne({ hash });
    if (!record) {
      await replyMissing(interaction);
      return;
    }

    const kind: 'upscale' | 'variation' =
      cmd && VARIATION_COMMANDS.has(cmd) ? 'variation' : 'upscale';
    await runCustom(interaction, buttonId, record, kind);
  }

  async function handleModalSubmit(interaction: ModalSubmitInteraction): Promise<void> {
    const modalId = interaction.customId;
    if (!modalId.startsWith('zoom-modal-')) return;

    const op = pendingZoom.get(modalId);
    pendingZoom.delete(modalId);

    const zoomValue = interaction.fields.getTextInputValue('zoom-value');
    const zoomFloat = parseFloat(zoomValue);
    if (Number.isNaN(zoomFloat) || zoomFloat < 1 || zoomFloat > 2) {
      await interaction.reply({
        content: 'Error: Zoom value must be between 1 and 2',
        flags: 64,
      });
      return;
    }

    if (!op) {
      await interaction.reply({ content: 'Error: Could not find operation data', flags: 64 });
      return;
    }

    const record: MidjourneyRecord = {
      url: '',
      hash: op.hash,
      flags: op.flags,
      msg_id: op.msgId,
      content: `${op.content} --zoom ${zoomValue}`,
    };
    await runCustom(interaction, op.buttonId, record, 'variation');
  }

  async function runCustom(
    interaction: ButtonInteraction | ModalSubmitInteraction,
    buttonId: string,
    record: MidjourneyRecord,
    kind: 'upscale' | 'variation',
  ): Promise<void> {
    const tag = `[custom ${correlationId()} ${kind} ${buttonId}]`;
    const t0 = Date.now();
    const at = (): string => `${tag} t+${Date.now() - t0}ms`;
    console.log(`${at()} start hash=${record.hash} msg=${record.msg_id}`);

    if (!interaction.deferred && !interaction.replied) await interaction.deferReply();
    console.log(`${at()} deferReply done`);

    const pendingProgressEdits: Promise<unknown>[] = [];
    let lastProgressAt = t0;

    let result: MJResultLike | null;
    try {
      result = await mjClient.Custom({
        customId: buttonId,
        msgId: record.msg_id,
        flags: record.flags,
        content: record.content,
        loading: (uri, progress) => {
          const now = Date.now();
          const gap = now - lastProgressAt;
          lastProgressAt = now;
          console.log(`${at()} recv progress ${progress} (gap +${gap}ms) uri=${shortUri(uri)}`);
          const editStart = now;
          pendingProgressEdits.push(
            interaction
              .editReply({
                content: `${record.content} (in progress ${progress})`,
                files: [uri],
              })
              .then(
                () => {
                  console.log(`${at()} sent progress ${progress} (took ${Date.now() - editStart}ms)`);
                },
                (err: unknown) => {
                  console.error(
                    `${at()} progress ${progress} edit failed (took ${Date.now() - editStart}ms):`,
                    err,
                  );
                },
              ),
          );
        },
      });
    } catch (err) {
      console.error(`${at()} Custom threw:`, err);
      await Promise.allSettled(pendingProgressEdits);
      console.log(`${at()} pending progress edits settled, sending error reply`);
      await interaction.editReply({ content: `Midjourney error: ${describeError(err)}` });
      console.log(`${at()} error reply done`);
      return;
    }

    if (!result) {
      console.warn(`${at()} Custom returned null`);
      await Promise.allSettled(pendingProgressEdits);
      console.log(`${at()} pending progress edits settled, sending no-image reply`);
      await interaction.editReply({ content: 'Midjourney returned no image.' });
      console.log(`${at()} no-image reply done`);
      return;
    }

    console.log(
      `${at()} Custom resolved uri=${shortUri(result.uri)} hash=${result.hash ?? '?'}`,
    );

    await persist(result, undefined);
    console.log(
      `${at()} persisted; awaiting ${pendingProgressEdits.length} in-flight progress edit(s)`,
    );

    const settleStart = Date.now();
    await Promise.allSettled(pendingProgressEdits);
    console.log(`${at()} progress edits settled (took ${Date.now() - settleStart}ms)`);

    const finalStart = Date.now();
    // Embed by URL instead of re-uploading bytes (see comment in handleDraw).
    await interaction.editReply({
      content: `**${record.content}**`,
      embeds: [{ image: { url: result.uri } }],
      components: buildRows(result.options ?? [], { keepAll: kind === 'upscale' ? false : false }),
    });
    console.log(
      `${at()} final edit done (took ${Date.now() - finalStart}ms) — total ${Date.now() - t0}ms`,
    );
  }

  async function persist(result: MJResultLike, description: string | undefined): Promise<void> {
    if (!result.hash || !result.id) return;
    const record: MidjourneyRecord = {
      url: result.uri,
      hash: result.hash,
      flags: result.flags,
      msg_id: result.id,
      content: result.content,
      ...(description !== undefined ? { description } : {}),
    };
    await collection.insertOne(record);
  }

  async function dispatch(interaction: Interaction): Promise<void> {
    if (interaction.isChatInputCommand()) {
      switch (interaction.commandName) {
        case 'draw':
          await handleDraw(interaction);
          return;
        case 'describe':
          await handleDescribe(interaction);
          return;
        case 'shorten':
          await handleShorten(interaction);
          return;
        case 'info':
          await handleInfo(interaction);
          return;
        case 'settings':
          await handleSettings(interaction);
          return;
        case 'reset':
          await handleReset(interaction);
          return;
        case 'fast':
          await handleFast(interaction);
          return;
        case 'relax':
          await handleRelax(interaction);
          return;
        case 'remix':
          await handleRemix(interaction);
          return;
        case 'face_swap':
          await handleFaceSwap(interaction);
          return;
        default:
          return;
      }
    } else if (interaction.isButton()) {
      await handleButton(interaction);
    } else if (interaction.isModalSubmit()) {
      await handleModalSubmit(interaction);
    }
  }

  discord.client.on(Events.InteractionCreate, (interaction) => {
    dispatch(interaction).catch((err: unknown) => {
      console.error('Interaction handler failed:', err);
    });
  });

  return { drawCommand, dispatch };
}

function buildDrawCommand(): SlashCommandBuilder {
  return new SlashCommandBuilder()
    .setName('draw')
    .setDescription('Draw a picture with Midjourney')
    .addStringOption((o) =>
      o.setName('prompt').setDescription('What you want Midjourney to draw').setRequired(true),
    ) as SlashCommandBuilder;
}

function buildDescribeCommand(): SlashCommandBuilder {
  return new SlashCommandBuilder()
    .setName('describe')
    .setDescription('Get Midjourney prompt suggestions for an image')
    .addStringOption((o) =>
      o.setName('image_url').setDescription('Public URL of the image to describe').setRequired(false),
    )
    .addAttachmentOption((o) =>
      o.setName('image').setDescription('Image to describe (alternative to image_url)').setRequired(false),
    ) as SlashCommandBuilder;
}

function buildShortenCommand(): SlashCommandBuilder {
  return new SlashCommandBuilder()
    .setName('shorten')
    .setDescription('Ask Midjourney to suggest shorter prompts')
    .addStringOption((o) =>
      o.setName('prompt').setDescription('The verbose prompt to shorten').setRequired(true),
    ) as SlashCommandBuilder;
}

function buildSimpleCommand(name: string, description: string): SlashCommandBuilder {
  return new SlashCommandBuilder().setName(name).setDescription(description) as SlashCommandBuilder;
}

function buildFaceSwapCommand(): SlashCommandBuilder {
  return new SlashCommandBuilder()
    .setName('face_swap')
    .setDescription('Swap the face from a source image onto a target image')
    .addStringOption((o) =>
      o.setName('target_url').setDescription('URL of the target (recipient) image').setRequired(false),
    )
    .addAttachmentOption((o) =>
      o.setName('target').setDescription('Target image attachment (alternative to target_url)').setRequired(false),
    )
    .addStringOption((o) =>
      o.setName('source_url').setDescription('URL of the source (face) image').setRequired(false),
    )
    .addAttachmentOption((o) =>
      o.setName('source').setDescription('Source face image attachment (alternative to source_url)').setRequired(false),
    ) as SlashCommandBuilder;
}

function pickImageUri(
  interaction: ChatInputCommandInteraction,
  urlOptionName: string,
  attachmentOptionName: string,
): string | null {
  const attachment = interaction.options.getAttachment(attachmentOptionName) as Attachment | null;
  if (attachment?.url) return attachment.url;
  return interaction.options.getString(urlOptionName);
}

function formatDescriptions(descriptions: string[]): string {
  if (descriptions.length === 0) return '(no descriptions returned)';
  return descriptions.map((d, i) => `${i + 1}️⃣ ${d}`).join('\n\n');
}

function formatShorten(result: MJShortenLike): string {
  const head = result.description ? `${result.description}\n\n` : '';
  if (result.prompts.length === 0) return `${head}(no shorter prompts returned)`;
  return head + result.prompts.map((p, i) => `${i + 1}. ${p}`).join('\n');
}

function formatInfo(info: MJInfoLike): string {
  return [
    `**Subscription:** ${info.subscription}`,
    `**Job mode:** ${info.jobMode}`,
    `**Visibility:** ${info.visibilityMode}`,
    `**Fast time remaining:** ${info.fastTimeRemaining}`,
    `**Lifetime usage:** ${info.lifetimeUsage}`,
    `**Relaxed usage:** ${info.relaxedUsage}`,
    `**Queued (fast):** ${info.queuedJobsFast}`,
    `**Queued (relax):** ${info.queuedJobsRelax}`,
    `**Running jobs:** ${info.runningJobs}`,
  ].join('\n');
}

function buildRows(
  options: MJOptions[],
  opts: { keepAll: boolean },
): ActionRowBuilder<ButtonBuilder>[] {
  const filtered = opts.keepAll
    ? options
    : options.filter((o) => !HIDDEN_BUTTON_LABELS.has(o.label));
  const rows: ActionRowBuilder<ButtonBuilder>[] = [];
  for (const o of filtered) {
    let row = rows[rows.length - 1];
    if (!row || row.components.length === 5) {
      row = new ActionRowBuilder<ButtonBuilder>();
      rows.push(row);
    }
    row.addComponents(
      new ButtonBuilder()
        .setCustomId(o.custom)
        .setLabel(o.label)
        .setStyle(o.style as ButtonStyle),
    );
  }
  return rows;
}

async function replyMissing(
  interaction: ButtonInteraction | ModalSubmitInteraction,
): Promise<void> {
  await interaction.reply({
    content: 'Error: the original generation was not found.',
    flags: 64,
  });
}

function describeError(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  return 'unknown error';
}
