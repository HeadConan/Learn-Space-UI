# Project Structure & Backend Handoff Guide

This repository keeps the root Vite + Express entry files intact for seamless AI Studio preview and local single-command startup, while cleanly separating frontend routing, API services, seed data, and modular backend code.

## Directory Layout

```text
├── server.ts                  # Thin Express + WS entry point (mounts /api, Vite dev, dist fallback)
├── server/                    # Modular backend (ready for DB, auth, and local extraction)
│   ├── README.md              # Backend module guide
│   ├── config/env.ts          # Env loader, port resolver, Gemini client factory
│   ├── types.ts               # Shared backend request/domain payload interfaces
│   ├── routes/
│   │   ├── index.ts           # Mounts all /api routers + /api/health + JSON 404
│   │   ├── knowledgeDelta.ts  # POST /api/knowledge-delta
│   │   ├── wandering.ts       # POST /api/wandering/companion
│   │   ├── agent.ts           # POST /api/agent/converse
│   │   ├── voice.ts           # POST /api/voice/crystallize
│   │   └── canvas.ts          # POST /api/canvas/discover-bridges
│   └── ws/voiceLive.ts        # WS /api/voice/live
├── src/
│   ├── main.tsx               # React root mounting src/app/AppRouter.tsx
│   ├── index.css              # Tailwind v4 global styles & theme tokens
│   ├── App.tsx                # Main Learn Space shell (Global Agent, Wandering, Grid, Canvas, Notes)
│   ├── app/
│   │   ├── AppRouter.tsx      # Top-level pathname router (core + auth + prototype routes)
│   │   └── routes.ts          # Route constants, self-themed paths, and legacy redirects
│   ├── services/              # Unified frontend API & WebSocket client layer
│   │   ├── config.ts          # Resolves VITE_API_BASE_URL / VITE_WS_BASE_URL
│   │   ├── apiClient.ts       # Typed apiPost helper (hook point for Bearer auth tokens)
│   │   ├── agentApi.ts        # Global Agent API
│   │   ├── gridApi.ts         # Weekly Knowledge Delta API
│   │   ├── voiceApi.ts        # Voice crystallize API & live WS URL builder
│   │   ├── canvasApi.ts       # Canvas bridge discovery API
│   │   ├── wanderingApi.ts    # Wandering companion API
│   │   └── index.ts           # Barrel export
│   ├── components/            # Feature UI components
│   │   ├── agent/             # Global Agent standalone page & composer
│   │   ├── auth/              # Login / Register page (/login, /register)
│   │   ├── artifact/          # Artifact workspace components
│   │   ├── canvas/            # Canvas graph & trajectory nodes
│   │   ├── grid/              # Grid workspace & Orientation Onboarding
│   │   ├── navigation/        # Cross-view navigation
│   │   ├── notes/             # Notes vault & Markdown editor
│   │   ├── onboarding/        # Shared LeftRail, cards, folder browser
│   │   ├── voice/             # Voice companion hook & UI
│   │   └── wandering/         # Wandering immersive reading workspace
│   ├── data/                  # Static/mock seed data (replace gradually with backend APIs)
│   ├── assets/images/         # Bundled illustrations (kept here for Vite build copy plugin)
│   └── prototypes/            # Standalone demo suites (/toefl, /calculus, /whiteboard, /grid/liquid, /onboarding, /downloading)
├── public/assets/aistudio/    # Public brand logo & uploaded static assets
└── docs/                      # Design, roadmap, and architecture docs
```

## API & WebSocket Endpoints

| Method | Path | Frontend Service | Handler |
| --- | --- | --- | --- |
| `GET` | `/api/health` | — | `server/routes/index.ts` |
| `POST` | `/api/knowledge-delta` | `src/services/gridApi.ts` | `server/routes/knowledgeDelta.ts` |
| `POST` | `/api/wandering/companion` | `src/services/wanderingApi.ts` | `server/routes/wandering.ts` |
| `POST` | `/api/agent/converse` | `src/services/agentApi.ts` | `server/routes/agent.ts` |
| `POST` | `/api/voice/crystallize` | `src/services/voiceApi.ts` | `server/routes/voice.ts` |
| `POST` | `/api/canvas/discover-bridges` | `src/services/canvasApi.ts` | `server/routes/canvas.ts` |
| `WS` | `/api/voice/live` | `src/services/voiceApi.ts` | `server/ws/voiceLive.ts` |

## Replacing Mock Data with Real Backend APIs

- Auth flows in `src/components/auth/ClaudeAuthPage.tsx` currently simulate SSO/OTP locally; wire them to `src/services/authApi.ts` once backend auth routes are ready.
- Seed datasets under `src/data/` (`globalAgent.ts`, `onboardingItems.ts`, `canvasGraph.ts`, `notesVault.ts`, `spaceFiles.ts`, `trajectoryLog.ts`, `pdfDocuments.ts`, `folderBrowserData.ts`) are the primary candidates to swap for real DB-backed endpoints.
- All frontend HTTP/WS requests now go through `src/services/`, so adding auth headers or pointing to a separate local backend port only requires editing `src/services/apiClient.ts` or `.env`.
