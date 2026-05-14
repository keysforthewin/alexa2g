import { strict as assert } from 'node:assert';
import type { ActionRowBuilder, ButtonBuilder } from 'discord.js';
import type { FakeInteractionState } from '../support/discord-mock.js';

export interface LastResponse {
  content?: string;
  files?: unknown[];
  components?: unknown[];
}

export function lastResponse(state: FakeInteractionState | undefined): LastResponse {
  if (!state) throw new Error('No interaction state captured');
  const all = [...state.replies, ...state.editReplies];
  const last = all[all.length - 1];
  assert.ok(last, 'No reply was captured');
  return last;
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
