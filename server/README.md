# Server Backend Modules

The root `server.ts` is kept as a thin entry point for AI Studio compatibility (`npm run dev` / `npm run start`). All backend logic lives in this directory so it can be extended locally with databases, authentication, and background jobs.

## Structure

- `config/env.ts` — Environment loading, port resolution, and Gemini SDK client factory.
- `types.ts` — Shared backend request/domain payload interfaces.
- `routes/index.ts` — Central `/api` router mount point, `/api/health`, and JSON 404 handler.
- `routes/knowledgeDelta.ts` — `POST /api/knowledge-delta`
- `routes/wandering.ts` — `POST /api/wandering/companion`
- `routes/agent.ts` — `POST /api/agent/converse`
- `routes/voice.ts` — `POST /api/voice/crystallize`
- `routes/canvas.ts` — `POST /api/canvas/discover-bridges`
- `ws/voiceLive.ts` — `WS /api/voice/live` (Gemini Live bidirectional audio stream)

## Local Backend Handoff Notes

1. Set `GEMINI_API_KEY` in `.env` (never commit secrets).
2. Add database/ORM clients under `server/db/` and auth middleware under `server/middleware/`.
3. If running the backend on a separate port or service locally, point the frontend at it via `VITE_API_BASE_URL` and `VITE_WS_BASE_URL` in `.env`.
