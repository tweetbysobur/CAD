# Integrations

| Service | Use | State |
| --- | --- | --- |
| Model provider | Reasoning. Any OpenAI style `/chat/completions` endpoint with streaming and tools | Working, tested live with Z.ai |
| GitHub | Learning, read only, through a Sprites connector | Working, tested on real repositories |
| Box | Learning from briefs and guides, read only, through a Sprites connector | Built, tested against a stand-in. Not yet used with a real account |
| Fly.io Sprites | Workspaces where CAD builds | Working, tested with real builds |
| Pinecone | Finding rules by meaning | Planned, phase 4. Postgres word search is used now |
| Figma, Telegram, MCP | | Later |

## How learning works
- CAD reads file lists, commit titles, package files, up to four source files and up to five guideline documents from each chosen repository. Its GitHub client can only send GET requests.
- Habits are counted in plain code. At least two repositories must show one, and 60% of those it applies to must agree.
- Written rules are picked by the model. Each needs an exact quote, which CAD looks up in the file. No match, no rule. A rule quoted from one repository is marked for checking.
- From Box, CAD reads up to eight .md or .txt documents the person picks, and treats them the same way. Its Box client can only send GET requests too.
- CAD stores the rule and the links, not the files.

## How building works
- Each person has one workspace Sprite, named `build-` and a hash. Each project is a folder in it.
- `write_file` saves one whole file. `edit_file` replaces one exact piece of text. Both refuse a file with a syntax error, because models sometimes damage code in long runs.
- `write_file` does not replace a file CAD has not read. A starter keeps its set-up in such files.
- Each file is stored with the rules that shaped it. After a run with commands, CAD copies the files back as they are now.
- `run_command` keeps the exit code and the output. A pipe fails when any part of it fails.
- `start_app` runs the app as a service on port 8080 and looks at a page the same way.
- `use_app` drives the running app in a real browser and measures it on a phone and a wide screen. The browser and a font come from npm, so the network stays closed.
- `past_work` opens files and pictures in the repositories the person chose. A model that sees describes each picture for the model that builds.
- `draw_scene` runs CAD's drawing tool in the workspace on a scene file, and gives back a score, what a viewer sees and at most three changes. It opens only when the app runs. Each picture gets four tries, all together twelve in a run, and the best try is kept. A check that finds the page weak opens each picture for two more.
- `check_work` holds the files against every rule, and the page against what the person sent and their own earlier work. The run cannot end with unchecked changes. After four rounds it ends, and the report names what is left.
- Thinking time is a setting for each model. Without a limit, GLM spent more than a minute thinking before its first action.

## Sprites facts checked in the Fly.io docs on 30 December 2026
- A connector holds the key. A Sprite calls `http://sprite.internal/v1/gateway/<provider>/<connection>/<path>` and never sees it.
- A connector belongs to the Fly.io organization, not to a visitor. So the GitHub connector covers the owner of this CAD. Letting other people connect their own GitHub needs a GitHub App.
- Workspaces can be made with `POST /v1/sprites`, or forked from a checkpoint of a template.
- A scoped token can limit CAD to Sprites with one name prefix, to a few actions, and to a maximum number of Sprites.
- A Sprite sleeps after 30 seconds with no connection. Running processes do not keep it awake. `sprite-env keep-awake --for` does, for up to an hour a call.
