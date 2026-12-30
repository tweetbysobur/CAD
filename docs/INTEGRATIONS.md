# Integrations

| Service | Use | State |
| --- | --- | --- |
| Model provider | Reasoning. Any OpenAI style `/chat/completions` endpoint with streaming and tools | Working, tested live with Z.ai |
| GitHub | Learning, read only, through a Sprites connector | Working, tested on real repositories |
| Fly.io Sprites | Workspaces where CAD builds | Planned, phase 5 |
| Pinecone | Finding rules by meaning | Planned, phase 4. Postgres word search is used now |
| Figma, Telegram, MCP | | Later |

## How learning works
- CAD reads file lists, commit titles, package files, up to four source files and up to five guideline documents from each chosen repository. Its GitHub client can only send GET requests.
- Habits are counted in plain code. At least two repositories must show one, and 60% of those it applies to must agree.
- Written rules are picked by the model. Each needs an exact quote, which CAD looks up in the file. No match, no rule. A rule quoted from one repository is marked for checking.
- CAD stores the rule and the links, not the files.

## Sprites facts checked in the Fly.io docs on 30 December 2026
- A connector holds the key. A Sprite calls `http://sprite.internal/v1/gateway/<provider>/<connection>/<path>` and never sees it.
- A connector belongs to the Fly.io organization, not to a visitor. So the GitHub connector covers the owner of this CAD. Letting other people connect their own GitHub needs a GitHub App.
- Workspaces can be made with `POST /v1/sprites`, or forked from a checkpoint of a template.
- A scoped token can limit CAD to Sprites with one name prefix, to a few actions, and to a maximum number of Sprites.
- A Sprite sleeps after 30 seconds with no connection. Running processes do not keep it awake. `sprite-env keep-awake --for` does, for up to an hour a call.
