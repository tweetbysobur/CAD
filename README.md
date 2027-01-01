<p align="center">
  <a href="https://cad-b747v.sprites.app"><img src=".github/images/banner.jpg" width="100%" alt="CAD. The agent that builds the way you build. A street of houses in one style, with a drafting compass standing beside the newest one."></a>
</p>

# CAD

**CAD is a helper that writes apps the way you write them.** It looks at the projects you have already made, learns how you like things, and builds the next one your way. You never start from scratch.

Your workflow. Your way of building.

- **Website:** https://cad-b747v.sprites.app
- **Built for:** [Fly.io Hack-mas](https://fly.io/hackmas) 2026, on Sprites, with Sprites connectors
- **Talk to us:** [X](https://x.com/tweetbysobur), [Telegram](https://t.me/tweetbysobur) or [email](mailto:tweetbysobur@gmail.com)

> The website still runs an older version. What you read here is the code in this repository.

## Explain it like I am seven

Imagine you love building houses with blocks. All your houses have a green roof and a round window, because you like them that way.

Now you want a new house. You ask a helper. A normal helper builds a house, but the roof is red and there is no round window. It does not know you.

**CAD walks down your street first.** It looks at every house you made. It says: "Ah, green roof. Round window. Got it." Then it builds the new house, and it looks like yours.

The houses are your apps. The helper is a computer program that can write code. That is CAD.

## How it works

| | You | CAD |
| --- | --- | --- |
| **1** | Pick your best projects on GitHub | Reads them. It never changes them |
| **2** | Look at the list of rules it found | Shows where it learned each one. You can fix or remove any |
| **3** | Type one sentence, like "Build a booking app for a barber shop" | Opens your closest projects and your own written guides, makes a plan, and writes the app |
| **4** | Close the page if you want | Keeps working. It tests the app, opens it in a real browser, and fixes what is wrong |
| **5** | Open your app | Gives you a report that says what works and what does not |

Here is a real one. We typed "Build a booking app for a barber shop". CAD drew the street, wrote the app and booked a test visit by itself. Then we asked for a few small fixes in the same place.

<img src=".github/images/made.jpg" width="100%" alt="The barber shop app CAD built. A drawn street with a red barber shop, a barber chair and a white booking panel with five services and prices.">

And this is how CAD shows where a rule came from. On the left is the rule. On the right is the line in our own project that taught it.

<img src=".github/images/rules.jpg" width="100%" alt="Four rules on the left. On the right, the file and the line in an earlier project where CAD learned the chosen rule.">

## Who it is for

People who build one project after another on their own.

- **Solo builders** with many ideas
- **Hackathon builders** who need a tested first version fast
- **Freelancers** who want each client project to start like their best one
- **Designers who code** and want new work to carry their taste

You need a few finished public projects on GitHub, because CAD learns from those. CAD starts new projects. It does not work inside a big project you already have.

## What makes it different

| Other AI tools | CAD |
| --- | --- |
| You explain your tools, names and taste again in every chat | It learned them from your work |
| You write a long rules file by hand | It finds the rules, and shows the line each one came from |
| It looks like everyone else's app | It opens your real pages and your own design guides before it draws |
| "Done!" even when it is broken | It must run the tests, use the app in a browser, and check your rules before it may finish |

## Try it

1. Open the [website](https://cad-b747v.sprites.app) and create an account.
2. Press **Learn from my GitHub** and choose your projects.
3. Read **Your rules**. Fix what is wrong.
4. Go to **Build** and say what you want. You can add up to four pictures.
5. Watch it work, or come back later.
6. Ask for changes in the same place.

## Is it safe?

| Question | Answer |
| --- | --- |
| Can CAD change my projects on GitHub? | No. It can only read |
| Does it keep my code? | No. It keeps the rules and links to where it found them. What it reads goes to the AI model for that job |
| Can the code it writes steal a password? | It runs on its own small computer, with no keys or passwords on it |
| Can other people see my projects? | Only the ones you share. You can stop sharing |

[More about safety, and what is not perfect yet](docs/SECURITY.md)

## What it cannot do yet

- **Open the app to everyone.** An app CAD builds opens only for people in our Fly.io organisation. The project page with pictures, files and test results can be shared with anyone.
- **Put code on GitHub or publish it.** You find the files on the project page.
- **Serve many people at once.** Each person needs their own Sprite, and our plan has room for a few. CAD says so when it is full.
- **Build big apps in one go.** It builds one main thing that works, and says what is missing.

It is free, with a limit of 2 new projects and 20 messages a day for each person.

We write down every test build, also the bad ones: [what we tried and what went wrong](docs/ROADMAP.md).

## How it uses Sprites

A [Sprite](https://fly.io/sprites) is a small computer in the cloud that sleeps when nobody needs it. A connector is a safe door to another service. The door holds the key, so CAD never sees it.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#e2f1ea", "primaryBorderColor": "#0b6b4f", "primaryTextColor": "#111a16", "lineColor": "#0b6b4f"}}}%%
flowchart LR
  You -->|one sentence| CAD["CAD, on its own Sprite"]
  CAD -->|reads your projects| GitHub["GitHub connector"]
  CAD -->|thinks, writes, looks| Model["Z.ai connector"]
  CAD -->|writes, tests and runs the app| Work["Your Sprite"]
  Work -->|the running app| You
```

- **CAD's own Sprite** runs the website, the agent and the database. It stays awake while there is work. If it restarts, the work goes on where it stopped.
- **Your Sprite** is where CAD writes, tests and runs your apps.
- **The GitHub connector** reads the projects you choose.
- **The Z.ai connector** gives CAD the models that plan, write code and look at pictures.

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
| [`src/lib/agent/`](src/lib/agent) | The agent: how it works through a job, its tools, and how it checks itself |
| [`src/lib/learn/`](src/lib/learn) | Learning from GitHub, and opening past projects and skills during a build |
| [`src/lib/model/`](src/lib/model) | One way to call any model, with retry and a second choice |
| [`src/app/`](src/app), [`src/components/`](src/components) | The website, made with Next.js and Tailwind |
| [`scripts/scene.mjs`](scripts/scene.mjs) | The drawing tool. It turns a list of solid shapes into a printed scene |
| [`docs/`](docs) | [Architecture](docs/ARCHITECTURE.md), [decisions](docs/DECISIONS.md), [integrations](docs/INTEGRATIONS.md), [database](docs/DATABASE.md), [security](docs/SECURITY.md) and [test builds](docs/ROADMAP.md) |

The print style of the art follows [RUA](https://github.com/tweetbysobur/RUA), an earlier project of ours. No RUA code is used.

Found a bug? [Open an issue](https://github.com/tweetbysobur/CAD/issues). Never send anyone your keys or `.env` files.
