<p align="center">
  <a href="https://cad-b747v.sprites.app"><img src=".github/images/banner.jpg" width="100%" alt="CAD. The agent that builds the way you build. A street of houses in one style, with a drafting compass standing beside the newest one."></a>
</p>

# CAD

**CAD is a personal AI agent that learns how you build from the projects you have already made, then builds the next one the same way.**

Your workflow. Your way of building.

**In plain words:** you show CAD some of your repositories. It turns your habits into short rules that you can read and correct. Then you type one sentence. CAD opens your closest projects to see how you did it, writes the new one, tests it, and gives you a running app.

- **Website:** https://cad-b747v.sprites.app
- **How it works inside:** [architecture](docs/ARCHITECTURE.md)
- **Why we built it this way:** [decisions](docs/DECISIONS.md)
- **Talk to us:** [X](https://x.com/tweetbysobur), [Telegram](https://t.me/tweetbysobur) or [email](mailto:tweetbysobur@gmail.com)

> Built for Fly.io Hack-mas 2026, on Sprites with Sprites connectors. All code here was written during the event. The website still runs the version before this one. Open sign-up comes with the next release.

**On this page**

1. [Who CAD is for](#who-cad-is-for)
2. [The problem](#the-problem)
3. [How CAD solves it](#how-cad-solves-it)
4. [A real example](#a-real-example)
5. [Our guiding principles](#our-guiding-principles)
6. [How to use it](#how-to-use-it)
7. [How we use Sprites and connectors](#how-we-use-sprites-and-connectors)
8. [Privacy and safety](#privacy-and-safety)
9. [Good to know](#good-to-know)
10. [For developers](#for-developers)
11. [Contact](#contact)

## Who CAD is for

**CAD is for people who build one project after another on their own.** You have a few finished projects on GitHub. They have a look and a way of working that is yours. You want the next one to have it too, without explaining it again.

| You are | What CAD does for you |
| --- | --- |
| **A solo builder** with many ideas | Starts the next one with your stack, your structure and your look already in place |
| **A hackathon builder** | Gives you a tested first version while you work on the idea and the demo |
| **A freelancer** | Starts each client project the way you made your best one |
| **A designer who codes** | Studies your real screens, so new work carries your taste |

**CAD is not for you yet** if you have no finished project to show it, or if you want an agent to work inside a large existing codebase. CAD starts new projects.

## The problem

AI tools can write code. They do not know you.

| The usual way | The problem |
| --- | --- |
| Explain your stack, names and taste in every chat | You write the same page again and again |
| Keep a long rules file | You have to notice your own habits first, and nobody checks that the rules were followed |
| Take what comes out | It works, and it looks like everyone else's |
| Fix it by hand | You spend the time you wanted to save |

## How CAD solves it

### 1. It learns from proof

CAD reads the repositories you choose. A habit counts only when at least two projects show it. A written rule counts only when CAD finds the exact words in your file. Keep, correct or remove any of them.

<img src=".github/images/rules.jpg" width="100%" alt="Three rules on the rules page: install packages with npm, build web apps with Next.js, write web and server code in TypeScript. Each says in how many repositories it was seen, with buttons to keep, correct or remove it.">

### 2. You say what you want

One sentence is enough. You can add up to four pictures of what you have in mind.

<img src=".github/images/build.jpg" width="100%" alt="The build page: What do you want to build? The box holds a picture of a barber shop and the sentence: A booking app for a barber shop that feels like this. An outline of the next house waits on the street.">

The street is your work. Each house stands for a project you have made. The compass draws the outline of the next one, and it rises as CAD finishes real steps.

### 3. It opens your real work, then builds

A rule cannot say how your front page is put together. So before it designs, CAD looks at pictures and code in your closest projects. Then it writes the files, runs the type check, the tests and the build, starts the app, and uses it in a real browser.

<img src=".github/images/working.jpg" width="100%" alt="CAD at work on a booking app for a barber shop. It works from 47 rules, has nine steps in its plan, and is looking through earlier projects.">

### 4. It checks the work against your rules

Before CAD may call the work done, a separate check goes through every rule and looks at the real files. What breaks a rule has to be fixed. After four rounds CAD stops, and its report names what is left.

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

We gave CAD our own projects and one sentence: **"Build a booking app for a barber shop."**

| What CAD did | What came out |
| --- | --- |
| Opened earlier projects | The pattern of the headline came from [TANSA](https://github.com/tweetbysobur/TANSA), and the way a scene is layered from [RUA](https://github.com/tweetbysobur/RUA) |
| Wrote the app | A visitor picks a service, a day and a free time. The owner has a page with a password |
| Ran the tests | They failed several times. CAD read each failure and fixed it, until 17 of 17 passed |
| Found bugs while testing | Two. One let a wrong password count as a sign in |
| Used the app in a browser | It booked a visit, reloaded, saw the booking, and cancelled it |

**What was not good.** The app worked, but its design was too plain. That is why CAD now looks at its own pages beside your screenshots, takes pictures from you, and has a drawing tool. [All trial builds, with what went wrong](docs/ROADMAP.md).

## Our guiding principles

| We believe | How CAD keeps it | See it yourself |
| --- | --- | --- |
| **You are the source** | What you say wins over what CAD learned | Correct a rule in **Your rules** |
| **Every rule has proof** | It links to the file and line, or says in how many projects it was seen | **See where this comes from**, under a rule |
| **Say only what is true** | CAD reports a check only when it ran. Failed commands stay in the log | Open any project |
| **Show why** | Each file names the rules behind it, and the file of yours it was modelled on | Open a file in a project |

## How to use it

You need a web browser and a GitHub username with public projects.

1. Open the [website](https://cad-b747v.sprites.app) and press **Create your account**.
2. Press **Learn from my GitHub**, enter your username, and choose the projects you are proud of.
3. Open **Your rules**. Correct what is wrong, remove what you do not want, and add your own.
4. Go to **Build**. Say what you want, with pictures if you have them.
5. Watch it work, or close the page and come back.
6. Read the report, then ask for changes in the same place. You can also teach CAD something new there.
7. Press **Share this project** on its page to give someone a page they can read without an account.

## How we use Sprites and connectors

CAD runs on a [Fly.io Sprite](https://fly.io/sprites) and builds in other Sprites. The connectors hold the keys. CAD calls them through an address on its Sprite and never sees a key.

| Part | What it does | State |
| --- | --- | --- |
| **CAD's own Sprite** | Runs the website, the agent and the database. It stays awake while there is work, then sleeps | Working |
| **Workspace Sprites** | Each person gets one. CAD writes, tests and runs the apps there | Working |
| **GitHub connector** | Reads the projects you choose, and opens them during a build | Working |
| **Z.ai connector** | The models that think, write code and look at pictures | Working |
| **Box connector** | Learns from briefs and guides kept in Box | Built and tested against a stand-in. Not used with a real account yet |

## Privacy and safety

| Question | Answer |
| --- | --- |
| Can CAD change my repositories? | No. Its GitHub code can only read |
| Which projects does it see? | Only public ones that you choose. Private ones work only for the owner of a CAD, with their own GitHub connected |
| Where does my code go? | What CAD reads goes to the AI model for that job. CAD keeps the rules and links, and drops the code when the build ends |
| Can the code it writes reach any keys? | No. A workspace holds no keys, and reaches only the npm registry and Google Fonts |
| Can other people see my work? | Only a project you share. You can stop sharing it |

[How it stays safe, with the known limits](docs/SECURITY.md).

## Good to know

- **It is free, with daily limits.** You can start 2 new projects and send 20 messages in 24 hours. There is also a daily total for everyone, because we pay for the models.
- **Few people can build at once.** Each person needs a workspace, and our Fly.io plan allows only a few. When none is free, CAD says so before it starts.
- **The newest parts are still being tried.** Seeing pages, your pictures, the drawing tool and the rule check are built and have tests. We are now trying them in full builds.
- **First versions are small.** CAD builds one main thing that works, and says in its report what is missing.
- **A running app is private for now.** Its address opens only for people in our Fly.io organisation. A shared project page is open to anyone with the link.
- **CAD does not push or deploy.** The files are in the project page.
- **A build takes time.** CAD reads, tests and checks before it says it is done.

## For developers

You need Node 22 or later and a key for a model provider.

```bash
npm install
cp .env.example .env.local   # then add your key
npm run dev                  # http://localhost:8080
npm run typecheck && npm test
```

[`.env.example`](.env.example) explains every setting. To run CAD on your own Sprite, connect GitHub and Z.ai to it, copy this repository there and run `scripts/sprite-setup.sh`. The first account becomes the owner, so create it before you share the address.

| Folder | What is in it |
| --- | --- |
| [`src/lib/agent/`](src/lib/agent) | The agent: its loop, its tools, and how it sees and checks its work |
| [`src/lib/learn/`](src/lib/learn) | Learning from GitHub and Box, and opening past projects during a build |
| [`src/lib/model/`](src/lib/model) | One way to call any model, with retry and a second choice |
| [`src/app/`](src/app), [`src/components/`](src/components) | The website, made with Next.js and Tailwind |
| [`scripts/scene.mjs`](scripts/scene.mjs) | The drawing tool. It turns a list of solid shapes into a printed scene with real light and shadow |
| [`docs/`](docs) | [Architecture](docs/ARCHITECTURE.md), [decisions](docs/DECISIONS.md), [integrations](docs/INTEGRATIONS.md), [database](docs/DATABASE.md), [security](docs/SECURITY.md) and [the order of work](docs/ROADMAP.md) |

The print style of the art follows [RUA](https://github.com/tweetbysobur/RUA), an earlier project of ours. No RUA code is used.

## Contact

- **X:** [@tweetbysobur](https://x.com/tweetbysobur)
- **Telegram:** [@tweetbysobur](https://t.me/tweetbysobur)
- **Email:** [tweetbysobur@gmail.com](mailto:tweetbysobur@gmail.com)
- **Found a bug?** [Open an issue](https://github.com/tweetbysobur/CAD/issues)

Never send anyone your keys or your `.env` files. We will never ask for them.
