# YouTube Subscribers Counter Widget

A modular embeddable widget app for displaying YouTube channel and live video metrics. The client uses explicit widget URLs so additional widgets can be added without hard-coding one widget into the entrypoint.

## Features

- YouTube subscriber count widget at `/youtube/subscribers/:channelId`
- YouTube concurrent viewers widget at `/youtube/concurrent-viewers/:channelId` (or `:videoId`)
- YouTube like count widget at `/youtube/likes/:channelId` (or `:videoId`)
- Automatic active public livestream discovery from a `channelId` (checks every 3 minutes while offline, locks on once live, and resumes 3-minute checking automatically when the stream ends)
- Subscriber, concurrent viewer, and like count refresh every 60 seconds by default (configurable via `?interval=`)
- Server-side TTL caching and in-flight request deduplication (Likes & Viewers share a single `videos.list` call and a single 3-minute live discovery lookup)
- Channel name and profile picture display
- YouTube logo badge in the widget UI
- Clickable widget that opens the channel on YouTube
- Consistent frosted-glass card design and Arial typography across all 3 widgets
- Theme options (`dark`, `light`, `transparent`), count formatting (`compact`, `raw`), and refresh interval (`?interval=`) supported consistently across all 3 widgets
- Like goal milestones (`?goals=20,25,30`) with progress bar, 1-minute goal-reached hold, confetti celebrations (1 burst per goal, 3 bursts 2s apart on the final goal), increase delta animation, and idle sparkle nudge
- Gea Framework + Vite client and Express API server with CORS enabled
- Docker and Docker Compose support
- ESLint configuration with Stylistic rules

## Prerequisites

- Node.js
- YouTube Data API v3 key

## Installation

Install the root development dependencies for linting:

```bash
npm install
```

Install the API server dependencies:

```bash
cd server
npm install
```

Install the client server dependencies:

```bash
cd ../client
npm install
```

Create environment files:

```bash
cd ../server
cp .env.schema.example .env.schema
```

```bash
cd ../client
cp .env.example .env
```

For local development, set `dbPath` in `server/.env.schema` to your KeePass database and store `YOUTUBE_API_KEY` there. Supply `KP_PASSWORD` to Varlock locally. Set `API_URL=http://localhost:3001` in `client/.env` for the sample schema. Docker and Azure pass `YOUTUBE_API_KEY` directly to the server at runtime.

## Usage

Start the API server:

```bash
cd server
npm start
```

Start the client server in another terminal:

```bash
cd client
npm run build
npm start
```

Or run the client in Vite dev mode with HMR:

```bash
cd client
npm run dev
```

### Docker

Create a root `.env` file and start both services with Docker Compose:

```bash
cp .env.example .env
# Set YOUTUBE_API_KEY (and API_URL if deploying to a remote host)
docker compose up -d --build
```

Open the YouTube subscribers widget:

```text
http://localhost:8080/youtube/subscribers/CHANNEL_ID
```

Replace `CHANNEL_ID` with a YouTube channel ID.

Open the concurrent viewers widget (pass your **Channel ID** to auto-detect your active public livestream, or a specific **Video ID**):

```text
http://localhost:8080/youtube/concurrent-viewers/CHANNEL_ID
```

Open the like count widget (pass your **Channel ID** to auto-detect your active public livestream, or a specific **Video ID**):

```text
http://localhost:8080/youtube/likes/CHANNEL_ID
```

Use query parameters to customize any widget:

```text
http://localhost:8080/youtube/subscribers/CHANNEL_ID?theme=light&interval=30
http://localhost:8080/youtube/concurrent-viewers/CHANNEL_ID?theme=light&format=raw
http://localhost:8080/youtube/likes/CHANNEL_ID?theme=light&goals=20,25,30
```

Available query parameters (shared defaults across all 3 widgets):

- `theme`: `dark` (default), `light`, or `transparent`
- `format`: omit for compact format (`K`/`M`, default), or use `raw` for comma-separated full counts
- `interval`: refresh interval in seconds (default: `60`, minimum: `5`)
- `goals` *(likes widget only)*: comma-separated positive integers (e.g. `20,25,30`); displays the smallest goal greater than the current like count, celebrates with confetti on each milestone, and advances to the next goal 1 minute after reaching the current one

Development watch mode is available for both apps:

```bash
npm run dev
```

Run linting from the repository root:

```bash
npm run lint
```

## API Endpoints

- `GET /api/channel/live/:channelId` checks for an active public livestream on the channel (cached 3 minutes) and returns `{ live, videoId }`.
- `GET /api/channel/subscribers/:channelId` returns the subscriber count.
- `GET /api/channel/name/:channelId` returns the channel name.
- `GET /api/channel/picture/:channelId` returns the channel profile picture URL.
- `GET /api/video/likes/:videoId` returns `{ likeCount, liveEnded }`.
- `GET /api/video/concurrent-viewers/:videoId` returns `{ concurrentViewers, liveEnded }`.

## Contributing

Fork the repository, create a feature branch, make focused changes, and open a pull request. Run `npm run lint` before submitting changes.

## License

Distributed under the MIT License.
