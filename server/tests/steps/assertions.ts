import { strict as assert } from 'node:assert';
import type { ActionRowBuilder, ButtonBuilder } from 'discord.js';
import type { FakeInteractionState } from '../support/discord-mock.js';

export interface LastResponse {
  content?: string;
  files?: unknown[];
  components?: unknown[];
  embeds?: unknown[];
}

export function lastResponse(state: FakeInteractionState | undefined): LastResponse {
  if (!state) throw new Error('No interaction state captured');
  const all = [...state.replies, ...state.editReplies];
  const last = all[all.length - 1];
  assert.ok(last, 'No reply was captured');
  return last;
}

/**
 * Returns every image URL referenced by a reply, whether attached as a file
 * (`files: [url]`) or embedded by URL (`embeds: [{image: {url}}]`). Use this
 * when asserting that the bot's final reply shows a particular image — it
 * decouples the assertion from the delivery mechanism, so the same step
 * works for both progress edits (which attach files) and final edits (which
 * embed by URL to skip the bot's download/reupload round-trip).
 */
export function referencedImageUrls(r: LastResponse): string[] {
  const urls: string[] = [];
  for (const f of r.files ?? []) {
    if (typeof f === 'string') urls.push(f);
  }
  for (const e of (r.embeds ?? []) as Array<{ image?: { url?: string } }>) {
    if (typeof e?.image?.url === 'string') urls.push(e.image.url);
  }
  return urls;
}

export function buttonLabels(state: FakeInteractionState | undefined): string[] {
  const last = lastResponse(state);
  const components = (last.components ?? []) as ActionRowBuilder<ButtonBuilder>[];
  const labels: string[] = [];
  for (const row of components) {
    const json = row.toJSON();
    for (const comp of json.components ?? []) {
      const c = comp as { label?: string };
      if (c.label) labels.push(c.label);
    }
  }
  return labels;
}
