<p align="center">
  <a href="https://cad-b747v.sprites.app"><img src=".github/images/banner.jpg" width="100%" alt="CAD. The agent that builds the way you build. A street of houses in one style, with a drafting compass standing beside the newest one."></a>
</p>

# CAD

**CAD is a personal AI agent that learns how you build from your own work, then plans, writes, tests and runs new projects your way.**

Your workflow. Your way of building.

**In plain words:** you show CAD projects you have already made. It turns your habits into short rules that you can read and correct. Then you type one sentence, or add a picture of what you have in mind. CAD opens your closest projects to see how you did it, builds the new one in its own computer, and gives you a link to the running app.

- **Website:** https://cad-b747v.sprites.app
- **How it works inside:** [architecture](docs/ARCHITECTURE.md)
- **Product details:** [PRD](docs/PRD.md)
- **Talk to us:** [X](https://x.com/tweetbysobur), [Telegram](https://t.me/tweetbysobur) or [email](mailto:tweetbysobur@gmail.com)

> Built for Fly.io Hack-mas 2026, on Sprites with Sprites connectors. All code here was written during the event.

**On this page**

1. [What CAD is](#what-cad-is)
2. [The problem](#the-problem)
3. [How CAD solves it](#how-cad-solves-it)
4. [A real example](#a-real-example)
5. [Our guiding principles](#our-guiding-principles)
6. [Who it is for](#who-it-is-for)
7. [How to use it](#how-to-use-it)
8. [What you can do](#what-you-can-do)
9. [How we use Sprites and connectors](#how-we-use-sprites-and-connectors)
10. [Privacy and safety](#privacy-and-safety)
11. [Good to know](#good-to-know)
12. [For developers](#for-developers)
13. [Contact](#contact)

## What CAD is

Everyone who builds has a way of doing it. The same tools, the same file names, the same kind of first screen, the same tests. It is in your past projects, and nobody has written it down.

CAD reads it there. Then it works like that.

| Say what you want | Watch it work |
| --- | --- |
| <img src=".github/images/build.jpg" alt="The build page: What do you want to build? A sentence and a picture stand in the box. An outline of the next house waits on the street."> | <img src=".github/images/working.jpg" alt="CAD at work on a booking app. It has looked at pictures and code in earlier projects and has added nine steps to its plan."> |

The street is your work. Each house stands for a project you have made, all in one style. The compass draws the outline of the next one, and it rises as CAD finishes real steps.

## The problem

AI tools can write code. They do not know you.

| The usual way | The problem |
| --- | --- |
| Explain your stack, names and taste in every chat | You write the same page again and again, and it is forgotten by tomorrow |
| Keep a long rules file | You have to notice your own habits first, and nobody checks that the rules were followed |
| Take what comes out | It works, and it looks like everyone else's |
| Fix it by hand | You spend the time you wanted to save |

## How CAD solves it

1. **It learns from proof.** CAD reads the repositories you choose. A habit counts only when at least two projects show it. A written rule counts only when CAD finds the exact words in your file. Every rule links to where it came from.
2. **It opens your real work.** A rule cannot say how your front page is put together. So before it designs, CAD looks at pictures and code in your closest projects.
3. **It builds and checks.** CAD writes the files, runs the type check, the tests and the build, starts the app, and uses it in a real browser.
4. **It holds the work against your rules.** Before it may call the work done, a separate check goes through every rule and looks at the real files. What breaks a rule has to be fixed.

Here is the same thing as a picture:

```mermaid
%%{init: {"theme": "base", "sequence": {"noteMargin": 22}, "themeVariables": {"actorBkg": "#0a6b4e", "actorBorder": "#0a6b4e", "actorTextColor": "#ffffff", "actorLineColor": "#3f9f7f", "signalColor": "#0a6b4e", "signalTextColor": "#0a6b4e", "noteBkgColor": "#e6f3ec", "noteBorderColor": "#3f9f7f", "noteTextColor": "#111a16", "sequenceNumberColor": "#ffffff"}}}%%
sequenceDiagram
  autonumber
  participant Y as You
  participant C as CAD
  participant G as Your GitHub
  participant W as Workspace Sprite
  Y->>C: Learn from these projects
  C->>G: Read them
  C-->>Y: Your rules, each with its source
  Y->>C: Build this, like this picture
  C->>G: Open the closest projects
  C->>W: Write files, test, build, start
  W-->>C: Real results and pictures of the page
  Note over C: Checks every rule and the design
  C->>W: Fix what falls short
  C-->>Y: A running app and a report
```

You can close the page while it works. CAD keeps going.

## A real example

This is from our own use, on real repositories.

**Learning.** From our own projects, CAD wrote rules like these:

<img src=".github/images/rules.jpg" width="100%" alt="Three rules on the rules page: install packages with npm, build web apps with Next.js, write web and server code in TypeScript. Each says in how many repositories it was seen, with buttons to keep, correct or remove it.">

It also found rules written in documents, such as this one from [RUA](https://github.com/tweetbysobur/RUA): "Avoid extra dependencies: prefer a simple file or what the project already has over adding a package."

**Building.** The request was one sentence: **"Build a booking app for a barber shop."**

| What CAD did | What came out |
| --- | --- |
| Opened earlier projects | The pattern of the headline came from TANSA, and the way a scene is layered from RUA |
| Wrote the app | A visitor picks a service, a day and a free time. The owner has a page with a password |
| Ran the tests | They failed several times. CAD read each failure and fixed it, until 17 of 17 passed |
| Found bugs while testing | Two. One let a wrong password count as a sign in |
| Used the app in a browser | It booked a visit, reloaded, saw the booking, and cancelled it |

The app worked, but its design was too plain. That is why CAD now looks at its own pages and at your screenshots, takes pictures from you, and has a drawing tool. [All trial builds, with what went wrong](docs/ROADMAP.md).

## Our guiding principles

| We believe | How CAD keeps it | See it yourself |
| --- | --- | --- |
| **You are the source** | What you say wins over what CAD learned. You can correct or remove any rule | **Your rules** |
| **Every rule has proof** | It links to the file and line, or says in how many projects it was seen | **See where this comes from**, under a rule |
| **Say only what is true** | CAD reports a check only when it ran. Failed commands stay in the log with their output | Open any project |
| **Show why** | Each file names the rules behind it, and the file of yours it was modelled on | Open a file in a project |
| **Your code stays yours** | CAD keeps rules and links. The code it opens during a build is dropped when the build ends | [Security](docs/SECURITY.md) |

## Who it is for

- **People who build often** and are tired of explaining the same choices.
- **Designers who code** and want new work to carry their own look.
- **Small teams** with a way of working that lives in old projects and not in a document.

## How to use it

You need a web browser. CAD needs an invite code for now.

1. Open the [website](https://cad-b747v.sprites.app) and press **Create your account**.
2. Press **Learn from my GitHub** and choose the projects you are proud of.
3. Open **Your rules**. Correct what is wrong and remove what you do not want. You can add your own.
4. Go to **Build**. Say what you want in a sentence. You can add up to four pictures of what you have in mind.
5. Watch it work, or close the page and come back.
6. Press **Open the app**. Then ask for changes in the same place.

## What you can do

| What you want to do | How |
| --- | --- |
| Make it look like something you saw | Paste, drop or choose a picture in the build box |
| Teach CAD something new | Tell it in any conversation, or add a rule yourself |
| See why a file looks the way it does | Open the project and press the file |
| See every command and its result | Open the project. Failed ones are there too |
| Stop a build | Press **Stop**. The files stay |
| Show a project to someone | Share it. They get a page they can read without an account |

## How we use Sprites and connectors

CAD runs on a [Fly.io Sprite](https://fly.io/sprites) and builds in other Sprites.

| Part | What it does | State |
| --- | --- | --- |
| **CAD's own Sprite** | Runs the website, the agent and the database. It stays awake while there is work, then sleeps | Working |
| **Workspace Sprites** | Each person gets one. CAD writes, tests and runs the apps there | Working |
| **GitHub connector** | Reads the projects you choose, and opens them during a build | Working |
| **Z.ai connector** | The models that think, write code and look at pictures | Working |
| **Box connector** | Learns from briefs and guides you keep in Box | Built and tested against a stand-in. Not used with a real account yet |

The connectors hold the keys. CAD calls them through an address on its Sprite and never sees a key.

## Privacy and safety

| Question | Answer |
| --- | --- |
| Can CAD change my repositories? | No. Its GitHub code can only read |
| Which projects does it see? | Only the ones you choose |
| Where does my code go? | What CAD reads goes to the AI model for that job. CAD keeps the rules and links |
| Can the code it writes reach my keys? | No. A workspace holds no keys, and reaches only the npm registry and Google Fonts |
| Can other people see my work? | Only a project you share. You can stop sharing it |

[How it stays safe, with the known limits](docs/SECURITY.md).

## Good to know

- **The newest parts are still being tried.** Seeing pages, inspiration pictures, the drawing tool and the rule check are built and have tests. We are now trying them in full builds.
- **The website can be a version behind.** We look at each new version ourselves before it goes live.
- **First versions are small.** CAD builds one main thing that works, and says in its report what is missing.
- **One running app at a time.** Each person has one workspace. Starting a new app replaces the one that runs.
- **The address of a running app is private for now.** It opens for people in the Fly.io organisation. The shared project page is open to anyone with the link.
- **CAD does not push or deploy.** The files are in the project page.
- **A build takes minutes, not seconds.** It reads, tests and checks before it says it is done.

## For developers

| Folder | What is in it |
| --- | --- |
| [`src/lib/agent/`](src/lib/agent) | The agent: its loop, its tools, and how it sees and checks its work |
| [`src/lib/learn/`](src/lib/learn) | Learning from GitHub and Box, and opening past projects during a build |
| [`src/lib/model/`](src/lib/model) | One way to call any model, with retry and a second choice |
| [`src/lib/workspace.ts`](src/lib/workspace.ts) | The workspace Sprites |
| [`src/app/`](src/app) and [`src/components/`](src/components) | The website, made with Next.js and Tailwind |
| [`scripts/scene.mjs`](scripts/scene.mjs) | The drawing tool. It turns a list of solid shapes into a printed scene with real light and shadow |
| [`scripts/street.py`](scripts/street.py) | Draws the street on CAD's own pages |
| [`docs/`](docs) | How each part works, and why |

You need Node 22 or later and a key for a model provider.

```bash
npm install
cp .env.example .env.local   # then add your key
npm run dev                  # http://localhost:8080
```

| Setting | What it is |
| --- | --- |
| `CAD_PROVIDERS` | The models, in the order CAD tries them. `look` is the one that sees pictures. Without it, CAD builds without looking |
| `CAD_PROVIDERS_FILE` | A file with the same list |
| The name in `apiKeyEnv` | The key for that provider. Not needed behind a connector |
| `CAD_GITHUB_URL`, `CAD_BOX_URL` | Where GitHub and Box are reached. On a Sprite, the connector's address |
| `SPRITES_TOKEN` | Lets CAD make workspaces. Limit it to Sprites named `build-`. Without it, CAD plans and does not build |
| `CAD_ON_SPRITE` | Set to `1` to keep the Sprite awake while there is work |
| `CAD_DATA_DIR` | Where the database lives |
| `CAD_SIGNUP_CODE` | The invite code |

**To run it on a Sprite,** connect GitHub and Z.ai to the Sprite, copy this repository there and run `scripts/sprite-setup.sh`.

Run the tests:

```bash
npm run typecheck
npm test
```

That is 60 tests.

Good pages to read next: [architecture](docs/ARCHITECTURE.md), [why we made each choice](docs/DECISIONS.md), [integrations](docs/INTEGRATIONS.md), [database](docs/DATABASE.md) and [the order of work](docs/ROADMAP.md).

The print style of the art follows [RUA](https://github.com/tweetbysobur/RUA), an earlier project of ours. No RUA code is used.

## Contact

- **X:** [@tweetbysobur](https://x.com/tweetbysobur)
- **Telegram:** [@tweetbysobur](https://t.me/tweetbysobur)
- **Email:** [tweetbysobur@gmail.com](mailto:tweetbysobur@gmail.com)
- **Found a bug?** [Open an issue](https://github.com/tweetbysobur/CAD/issues)

Never send anyone your keys or your `.env` files. We will never ask for them.
