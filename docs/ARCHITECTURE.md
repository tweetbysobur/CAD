# Architecture

One Next.js app holds the screens, the API and the agent. It runs on one Sprite. Building happens in separate Sprites.

```mermaid
flowchart LR
  P[Person] --> W[CAD app on the cad Sprite]
  W --> A[Agent loop]
  A --> T[Tool registry]
  A --> M[Model gateway]
  T --> D[(Postgres, PGlite)]
  A --> D
  M --> C[Sprites connector]
  C --> L[Model provider]
  W --> H[Learning]
  H --> G[GitHub connector, read only]
  H --> D
  H --> M
  T --> S[Workspace Sprites]
```

| Part | File |
| --- | --- |
| Agent loop | `src/lib/agent/run.ts` |
| Tools: schema, permission, label, time limit | `src/lib/agent/tools.ts` |
| Model gateway: job routing, streaming, retry, fallback, usage | `src/lib/model/gateway.ts` |
| Rules: what CAD knows, and finding what bears on a request | `src/lib/rules.ts` |
| Learning: GitHub client, habits, written rules | `src/lib/learn/` |
| Seeing pictures and pages, and the check against every rule | `src/lib/agent/eye.ts` |
| Drawing scenes in the workspace | `scripts/scene.mjs` |
| Opening past projects during a build | `src/lib/learn/past.ts` |
| The street drawing | `scripts/street.py`, `src/components/street.tsx` |
| Holding the Sprite awake during work | `src/lib/awake.ts` |
| Accounts and sessions | `src/lib/auth.ts`, `src/lib/session.ts` |
| Database and migrations | `src/lib/db.ts`, `migrations/` |

## A run
1. `POST /api/runs` stores the instruction, starts the loop and answers at once.
2. The loop finds the rules that bear on the instruction, calls the model, runs its tools and repeats. Each event goes to `run_events`.
3. `GET /api/runs/:id/events` replays stored events, then follows new ones. Any tab can join late or leave.
4. If the process restarts, every run that was going continues by itself from its last stored step. After three restarts CAD gives up on it and says so.
