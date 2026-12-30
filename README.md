# CAD

**An agent that learns how you build, then builds your way.**

AI tools can write code, but you still explain your stack, your naming and your design taste every time. CAD keeps what it knows about how you work as short rules you can read, correct and remove. It follows them when it works for you, and shows which ones it used.

Built for Fly.io Hack-mas 2026. All code in this repository was written during the event. The drawing style follows [RUA](https://github.com/tweetbysobur/RUA), an earlier project by the same person. No RUA code is used.

## What works today

| Part | State |
| --- | --- |
| Accounts, sessions, sign-in limits | Working |
| Your profile: add, correct and remove rules, each with its source | Working |
| Agent: plans and acts with tools, streams its work, keeps going when you close the page, can be stopped | Working |
| Projects and plans | Working |
| Several model providers, with retry and fallback | Working. Tested live with Z.ai |
| Learning from GitHub | Not built yet |
| Building in a Fly.io Sprite | Not built yet |

[docs/ROADMAP.md](docs/ROADMAP.md) has the order of work.

## Run it

You need Node 22 or later and a key for a model provider.

```bash
npm install
cp .env.example .env.local   # then add your key
npm run dev                  # http://localhost:8080
```

`npm test` runs the tests. `npm run typecheck` checks the types.

## Settings

| Variable | What it is |
| --- | --- |
| `CAD_PROVIDERS` | JSON list of model providers, in the order CAD tries them |
| `CAD_PROVIDERS_FILE` | A file with the same list, used instead of `CAD_PROVIDERS` |
| The name in `apiKeyEnv` | The key for that provider. Not needed behind a Sprites connector |
| `CAD_DATA_DIR` | Where the database lives. Default `.data/pg` |
| `CAD_SIGNUP_CODE` | Invite code. In production nobody can join after the first account without one |

## Documents

[Product](docs/PRD.md), [architecture](docs/ARCHITECTURE.md), [database](docs/DATABASE.md), [integrations](docs/INTEGRATIONS.md), [security](docs/SECURITY.md), [decisions](docs/DECISIONS.md), [roadmap](docs/ROADMAP.md), [demo script](docs/DEMO.md)
