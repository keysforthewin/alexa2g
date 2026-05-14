# alexa2

A Discord bot that exposes Midjourney as Discord slash commands. Type `/draw a red panda` in Discord, get an image back, click the upscale/variation/zoom buttons.

## Configure

You need four things: a Discord bot, a Midjourney-enabled Discord server, a Midjourney user token, and a MongoDB instance.

### 1. Create the Discord bot

1. Go to <https://discord.com/developers/applications> and click **New Application**.
2. In the sidebar, open **Bot** → click **Reset Token** and copy the token. This is your `discord.token`.
3. On the **General Information** page, copy the **Application ID**. This is your `discord.application_id`.
4. In the sidebar, open **Installation** (or **OAuth2 → URL Generator**), select scope `applications.commands` (and `bot` if using the URL generator), and use the generated URL to add the bot to your server.

### 2. Subscribe to Midjourney and add it to your server

The bot drives Midjourney by impersonating you in a Discord channel where the Midjourney bot is present. You need an active Midjourney subscription.

1. Subscribe at <https://www.midjourney.com> (Basic plan or higher).
2. Either join the official Midjourney Discord server, **or** invite the Midjourney bot to your own server: <https://discord.com/oauth2/authorize?client_id=936929561302675456&scope=bot>.
3. Pick a channel where Midjourney works and where your alexa2 bot will operate. They must be the same channel.

### 3. Get your Midjourney (Discord user) token

The `midjourney.api_key` is your **Discord user token**, not a Midjourney API key. The `midjourney` npm package authenticates by acting as you over the Discord gateway.

1. Open Discord in a web browser and log in.
2. Open DevTools (`F12` or `Ctrl+Shift+I`).
3. Go to the **Network** tab and refresh the page.
4. Click any request to `discord.com/api/...`.
5. In **Request Headers**, find `authorization:` — copy that value. That's your token.

Treat this token like a password. Anyone who has it can act as you on Discord.

### 4. Get the server and channel IDs

1. In Discord, enable **Settings → Advanced → Developer Mode**.
2. Right-click the server where Midjourney lives → **Copy Server ID** → this is `midjourney.server`.
3. Right-click the channel where you want to draw → **Copy Channel ID** → this is `midjourney.channel`.

### 5. Run MongoDB

Any reachable MongoDB works. Locally:

```bash
docker run -d --name alexa2-mongo -p 27017:27017 mongo:7
```

Or use the bundled `docker-compose.yml` at the repo root, which runs Mongo and the bot together.

### 6. Write a `.env` file

Configuration lives in a `.env` file at the repo root. Copy the template and fill in the values you collected above:

```bash
cp .env.example .env
```

Then edit `.env`:

```
DISCORD_TOKEN=your-discord-bot-token
DISCORD_APPLICATION_ID=your-discord-application-id
MIDJOURNEY_API_KEY=your-discord-user-token
MIDJOURNEY_SERVER=your-discord-server-id
MIDJOURNEY_CHANNEL=your-discord-channel-id
STORAGE_URL=mongodb://127.0.0.1:27017
STORAGE_DB_NAME=alexa2
```

`.env` (and `.env.prod`) are gitignored — they hold real secrets, don't commit them. For production, create a `.env.prod` file with the same keys and set `NODE_ENV=production`.

## Run

```bash
cd server
npm install
npm start           # NODE_ENV defaults to development
```

For local hacking:

```bash
npm run dev         # restarts on file changes
npm run typecheck   # tsc --noEmit
npm test            # Cucumber feature tests (uses mongo-memory-server, no real Discord)
```

To run against `.env.prod` instead of `.env`:

```bash
NODE_ENV=production npm start
```

Or use the bundled launcher (`server/alexa2.sh`) which sets `NODE_ENV=production` and uses `nvm use 22`.

To run the whole stack (Mongo + bot) in Docker, from the repo root:

```bash
docker compose up -d
```

The compose file pulls env vars from `.env` via `env_file:` and overrides `STORAGE_URL` to point at the `mongo` service hostname. It also bind-mounts `./server` into the container so source edits are picked up on `docker compose restart bot` — no rebuild needed. The container's `node_modules` is preserved via an anonymous volume; rebuild (`docker compose up --build`) only when `package.json` changes.

When the bot starts it logs `Logged in as <BotName>#1234` and `Registered N slash command(s).` That's the signal it's ready.

## Use it in Discord

In the configured channel, type `/` and the bot's commands will autocomplete. Available commands:

| Command | What it does |
| --- | --- |
| `/draw prompt:<text>` | Generates 4 images and posts them with upscale (U1–U4), variation (V1–V4), reroll, vary (strong/subtle), zoom out (1.5x/2x), pan, and custom zoom buttons. Clicking a button runs the underlying Midjourney action and posts the result. |
| `/describe image_url:<url>` *or* `image:<attachment>` | Returns four prompt suggestions for the given image. |
| `/shorten prompt:<text>` | Returns suggestions for shorter, cleaner versions of a verbose prompt. |
| `/face_swap target_url:<url>` *or* `target:<attachment>` + `source_url:<url>` *or* `source:<attachment>` | Applies the face from the source image onto the target image. |
| `/info` | Subscription tier, fast-time remaining, queue depth, lifetime usage. |
| `/settings` | Prints your current Midjourney settings as text. |
| `/reset` | Resets your Midjourney settings to defaults. |
| `/fast` | Switch to Fast generation mode. |
| `/relax` | Switch to Relax generation mode. |
| `/remix` | Toggle Remix mode. |

For `/draw`, the buttons under each result work exactly like Midjourney's own buttons — clicking **U2** upscales image 2, **V3** generates variations of image 3, **🔍 Custom Zoom** opens a modal where you can type a `--zoom <value>`, and so on.

For `/describe` and `/face_swap`, either paste a public URL or drop an attachment into the slash command — if you provide both, the attachment wins.
