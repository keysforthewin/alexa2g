# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this bot does

A Discord bot that exposes the full surface of the `midjourney` npm package as Discord slash commands:

- `/draw <prompt>` — text-to-image (`Imagine`); replies with the image plus Midjourney's upscale/variation/reroll/zoom buttons. Clicking a button re-uses the same `Custom()` path, so variations, upscales, rerolls, pans, vary-strong/subtle, and preset zoom outs all work via button passthrough.
- `/describe <image_url? | image?>` — image-to-prompt-suggestions (`Describe`).
- `/shorten <prompt>` — prompt simplification suggestions (`Shorten`).
- `/info` — subscription / fast-time / queue status (`Info`).
- `/settings` — current Midjourney settings as text (`Settings`).
- `/reset` — reset Midjourney settings (`Reset`).
- `/fast`, `/relax` — switch generation mode (`Fast` / `Relax`).
- `/remix` — toggle remix mode (`SwitchRemix`).
- `/face_swap <target_url? | target?> <source_url? | source?>` — apply a source face to a target image (`FaceSwap`).

It also runs an **AntiIdle** module: when Discord's AFK timer moves a user out of any configured voice channel (`ANTIIDLE_CHANNELS`) into the guild's AFK channel, the bot immediately pulls them back to the channel they came from. No slash command — just an event listener. Optional: if `ANTIIDLE_CHANNELS` is unset, the module is silently skipped.

The custom-zoom modal flow (`/draw` → Custom Zoom button → text input for `--zoom X`) is still wired explicitly because Midjourney returns a special button for it.

## Repo layout

- `server/` — the bot. TypeScript, ESM (`"type": "module"`), no build step.
  - `server/src/` — source. Seven modules:
    - `alexa2.ts` — entry point; direct composition (no plugin framework).
    - `config.ts` — typed wrapper around the `config` npm package.
    - `storage.ts` — Mongo connection + `getCollection()`.
    - `discord.ts` — discord.js login + slash-command registration. Intents include `GuildVoiceStates` so the AntiIdle module can observe voice transitions.
    - `midjourney.ts` — all slash command handlers (`/draw`, `/describe`, `/shorten`, `/info`, `/settings`, `/reset`, `/fast`, `/relax`, `/remix`, `/face_swap`), button handlers, zoom modal.
    - `antiidle.ts` — `voiceStateUpdate` listener. Returns users to the antiidle channel they came from whenever Discord's AFK timer moves them to the guild AFK channel.
    - `types.ts` — `AppConfig`, `MidjourneyRecord`, `MidjourneyClient`, etc.
  - `server/tests/` — Cucumber BDD tests.
    - `features/*.feature` — Gherkin scenarios.
    - `steps/*.ts` — step definitions.
    - `support/` — `world.ts` (Cucumber world; boots mongo-memory-server + mocks), `midjourney-mock.ts`, `discord-mock.ts`.
- `server/config/` — `default.json`, `development.json`, `staging.json`, `production.json`. The non-default files contain real third-party API keys and Discord tokens checked into git. **Treat the directory as sensitive — don't paste contents into chat output or external tools.**

## Running

```bash
cd server
npm install
npm start            # tsx ./src/alexa2.ts — picks up NODE_ENV
npm run dev          # tsx watch
npm run typecheck    # tsc --noEmit
npm test             # cucumber-js, all features
npm test -- tests/features/draw.feature                # one feature
npm test -- --name "draw replies with the image"       # one scenario by name regex
npm test -- --tags @wip                                # by Gherkin tag
```

`server/alexa2.sh` is the production launcher (`NODE_ENV=production`, `nvm use 22`). VS Code's `launch.json` runs `npm start` with `NODE_ENV=development`. The repo-root `docker-compose.yml` stands up Mongo + the bot together (Dockerfile in `server/`); it injects `storage.url` via `NODE_CONFIG` so the container doesn't need its own config file. The `bot` service bind-mounts `./server` to `/app` with an anonymous volume on `/app/node_modules`, so `docker compose restart bot` picks up source changes without a rebuild. Rebuild (`docker compose up --build`) is only needed when `package.json` / `package-lock.json` change.

"Is it broken?" means: `npm run typecheck` passes, `npm test` is green, and the bot boots, connects to Discord, and responds to its slash commands.

## Architecture

There is no plugin framework. `alexa2.ts` is the composition root:

```ts
const cfg = getConfig();
const storage = await connectStorage(cfg.storage);
const discord = await connectDiscord(cfg.discord);
const mjClient = new Midjourney({ ... });
await mjClient.Connect();
await initMidjourney({ discord, storage, mjClient });
```

`initMidjourney` accepts a `MidjourneyClient` interface (defined in `types.ts`). Production passes the real `Midjourney` client from the `midjourney` npm package; tests pass `MockMidjourneyClient`. That seam is the entire reason the tests can run without hitting Discord or paying for Midjourney credits.

### Command flows

`/draw`:
1. User runs `/draw prompt:<text>` in Discord.
2. `midjourney.ts` `handleDraw` defers the reply, calls `mjClient.Imagine(prompt)`.
3. On success, writes `{description, url, hash, flags, msg_id, content}` to the `midjourney` Mongo collection, then `editReply`s with the image + button rows.
4. Button clicks (`MJ::JOB::upsample::N::HASH`, `MJ::JOB::high_variation::N::HASH`, `MJ::CustomZoom::HASH`, etc.) come back as `InteractionCreate` button events. `handleButton` parses the `MJ::` customId, looks up the record by hash in Mongo, calls `mjClient.Custom(...)`, persists, and replies.
5. The `MJ::CustomZoom::HASH` button opens a `ModalBuilder`. `handleModalSubmit` validates the zoom value, appends `--zoom <value>` to the original content, and calls `Custom`.

Other commands (`/describe`, `/shorten`, `/info`, `/settings`, `/reset`, `/fast`, `/relax`, `/remix`, `/face_swap`):
- Each defers, calls the matching `mjClient.*` method, and replies with text (or, for `/face_swap`, the returned image).
- They do **not** persist to Mongo — they are one-shot. Button rows on results from `Describe`/`Shorten`/`Settings` are intentionally not rendered because their customIds don't fit the `MJ::JOB::cmd::index::hash` shape that `handleButton` looks up. Users toggle settings via the explicit `/fast`, `/relax`, `/remix`, `/reset` commands instead.
- For image-input commands (`/describe`, `/face_swap`), both a URL option and a Discord attachment option are accepted. If both are present, the attachment's CDN URL wins. The npm package's `Describe(uri)` is used either way; `DescribeByBlob` is not used because the Discord attachment URL is already a valid public URI from Midjourney's perspective.

AntiIdle (`antiidle.ts`):
- Pure event listener — no slash commands, no Mongo. Wired in `alexa2.ts` only when `cfg.antiidle.channels` is non-empty.
- On `voiceStateUpdate`: if `oldState.channelId` is in the configured set AND `newState.channelId === newState.guild.afkChannelId`, calls `newState.setChannel(oldState.channelId, ...)` to return them. The loop is naturally self-terminating because the return move's `oldState.channelId` is the AFK channel, not an antiidle channel.
- Requires the bot role to have **Move Members** on the guild and the guild to have AFK configured (Server Settings → Voice → AFK Channel + Timeout).

### customId scheme

```
MJ::JOB::<cmd>::<index>::<hash>      # upsample, variation, high_variation, pan_*, etc.
MJ::CustomZoom::<hash>               # zoom modal trigger
zoom-modal-<timestamp>-<rand>        # ephemeral modal ID, mapped via pendingZoom map
```

The variation set (`low_variation`, `high_variation`, `pan_*`) and upscale set are both handled by the same `runCustom(...)` path — Midjourney's `Custom()` call takes the buttonId verbatim, so the distinction is mostly historical.

## Testing

`@cucumber/cucumber` runs `.feature` files; step files are TypeScript loaded via `node --import tsx`.

The `CustomWorld` (`tests/support/world.ts`) is built fresh per scenario:
- `BeforeAll` boots one shared `MongoMemoryServer`.
- `Before` connects a `Storage` to it, instantiates `MockMidjourneyClient`, `createFakeDiscordBot()`, and `initMidjourney(...)`.
- `After` clears the `midjourney` collection and closes the storage handle.

Tests drive the bot via `world.module.dispatch(fakeInteraction)` rather than through the EventEmitter, so the dispatch is awaited synchronously.

## Conventions worth respecting

- All `src/` files are TypeScript with `strict` + `noUncheckedIndexedAccess` enabled. Run `npm run typecheck` before committing.
- Production runs TS directly via `tsx`. No `dist/`, no `tsc` build step. `tsx` is a runtime dep (not devDep) because the Dockerfile does `npm ci --omit=dev`.
- The Midjourney client is **always** injected via the `MidjourneyClient` interface — never instantiate the `Midjourney` npm class anywhere except in `alexa2.ts`. This keeps `midjourney.ts` testable.
- Don't reintroduce a plugin framework. A handful of modules wired directly in `alexa2.ts` don't need one — if you add another module, wire it the same way.
- `presence.guild_id`, `steam.*`, and the channel-name keys still exist in the JSON configs but are unused by this codebase. Don't churn them — the JSONs hold real secrets.

## Required config keys (per env file)

- `discord.token`, `discord.application_id`
- `midjourney.api_key`, `midjourney.server`, `midjourney.channel`
- `storage.url` (in `default.json`), `storage.db_name`

Optional:

- `ANTIIDLE_CHANNELS` (env var) — comma-separated voice channel IDs to keep users in. Empty/unset disables the AntiIdle module entirely.

A local MongoDB must be running for `connectStorage` to resolve.
