# CAD

**An agent that learns how you build, then builds your way.**

AI tools can write code, but you still explain your stack, your naming and your design taste every time. CAD keeps what it knows about how you work as short rules you can read, correct and remove. It follows them when it works for you, opens your past projects to see how you did it, and shows which rules and files it used.

Built for Fly.io Hack-mas 2026. All code in this repository was written during the event. The drawing style follows [RUA](https://github.com/tweetbysobur/RUA), an earlier project by the same person. No RUA code is used. `scripts/street.py` draws the street: every dot comes from a calculated light, not from an image model. It needs Python with numpy and Pillow, and only when you change the drawing.

## What works today

| Part | State |
| --- | --- |
| Accounts, sessions, sign-in limits | Working |
| Your profile: add, correct and remove rules, each with its source | Working |
| Agent: plans and acts with tools, streams its work, keeps going when you close the page, can be stopped | Working |
| Projects and plans | Working |
| Several model providers, with retry and fallback | Working. Tested live with Z.ai |
| Learning from GitHub: reads the repositories you choose, finds habits and written rules, links each to its line | Working |
| Learning from Box: reads the .md and .txt documents you choose, and links each rule to its document | Built and tested against a stand-in. Not yet used with a real Box account |
| Studying your past work: during a build it opens files in the projects it learned from, and names the ones it modelled a new file on | Working |
| Inspiration: attach up to 4 pictures, and CAD looks at them and follows them | Built. Being tried now |
| Seeing: CAD looks at pictures in your repositories and at its own pages, and corrects what falls short | Built. Being tried now |
| Drawing: `scripts/scene.mjs` turns a list of solid shapes into a printed scene with real light and shadow | Built. Being tried now |
| Rule check: every rule is held against the real files before CAD calls the work done | Built. Being tried now |
| Building: writes documents and code in a Fly.io Sprite, runs checks, starts the app, and shows the rules behind each file | Working |
| Sharing: a read only page of one project, for people without an account. Private until you share it | Working |

[docs/ROADMAP.md](docs/ROADMAP.md) has the order of work.

## Run it

You need Node 22 or later and a key for a model provider.

```bash
npm install
cp .env.example .env.local   # then add your key
npm run dev                  # http://localhost:8080
```

To run it on a Fly.io Sprite, connect Z.ai, GitHub and, if you want it, Box to the Sprite, copy this repository there and run `scripts/sprite-setup.sh`. The Sprite reaches them through connectors and holds no key.

`npm test` runs the tests. `npm run typecheck` checks the types.

## Settings

| Variable | What it is |
| --- | --- |
| `CAD_PROVIDERS` | JSON list of model providers, in the order CAD tries them. A model is a name, or `{"model": "...", "effort": "low"}` to say how long it may think |
| `CAD_PROVIDERS_FILE` | A file with the same list, used instead of `CAD_PROVIDERS` |
| The name in `apiKeyEnv` | The key for that provider. Not needed behind a Sprites connector |
| `CAD_GITHUB_URL` | Where GitHub is reached. On a Sprite, the connector's gateway address |
| `CAD_BOX_URL` | Where Box is reached. Optional. On a Sprite, the connector's gateway address |
| `CAD_ON_SPRITE` | Set to `1` to hold the Sprite awake while there is work |
| `SPRITES_TOKEN` | A Fly.io key that lets CAD make workspaces. Limit it to Sprites named `build-`. Without it, CAD plans and does not build |
| `CAD_DATA_DIR` | Where the database lives. Default `.data/pg` |
| `CAD_SIGNUP_CODE` | Invite code. In production nobody can join after the first account without one |

## Documents

[Product](docs/PRD.md), [architecture](docs/ARCHITECTURE.md), [database](docs/DATABASE.md), [integrations](docs/INTEGRATIONS.md), [security](docs/SECURITY.md), [decisions](docs/DECISIONS.md), [roadmap](docs/ROADMAP.md), [demo script](docs/DEMO.md)
