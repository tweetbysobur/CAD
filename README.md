<p align="center">
  <a href="https://cad-b747v.sprites.app"><img src=".github/images/banner.jpg" width="100%" alt="CAD. The agent that builds the way you build. A street of houses in one style, with a drafting compass standing beside the newest one."></a>
</p>

# CAD

**CAD is a personal AI agent that learns how you build from your past projects, then builds your next app the same way.**

You choose projects on GitHub. CAD reads them and writes down your habits as short rules. Then you type one sentence. CAD plans the app, writes it, tests it, looks at it in a real browser and tells you what works.

**In plain words:** CAD is a helper that writes apps the way you write them. You never start from scratch.

- **Website:** https://cad-b747v.sprites.app
- **Code:** https://github.com/tweetbysobur/CAD
- **Built for:** [Fly.io Hack-mas](https://fly.io/hackmas), on Sprites, with Sprites connectors
- **Talk to us:** [X](https://x.com/tweetbysobur), [Telegram](https://t.me/tweetbysobur) or [email](mailto:tweetbysobur@gmail.com)

> CAD is a first version. It runs on a small Fly.io plan, so only a few people can build at the same time. You can sign in and see your rules even when it is full.

**On this page**

1. [Explain it like I am seven](#explain-it-like-i-am-seven)
2. [The problem](#the-problem)
3. [How CAD solves it](#how-cad-solves-it)
4. [A real example](#a-real-example)
5. [Our guiding principles](#our-guiding-principles)
6. [Who it is for](#who-it-is-for)
7. [How to use it](#how-to-use-it)
8. [Is it safe?](#is-it-safe)
9. [How it uses Sprites](#how-it-uses-sprites)
10. [What it cannot do yet](#what-it-cannot-do-yet)
11. [Words to know](#words-to-know)
12. [For developers](#for-developers)
13. [Contact us](#contact-us)

## Explain it like I am seven

Imagine you love building houses with blocks. All your houses have a green roof and a round window, because you like them that way.

Now you want a new house. You ask a helper. A normal helper builds a house, but the roof is red and there is no round window. It does not know you.

**CAD walks down your street first.** It looks at every house you made. It says: "Ah, green roof. Round window. Got it." Then it builds the new house, and it looks like yours.

The houses are your apps. The helper is a computer program that can write code. That is CAD.

## The problem

An AI agent is a program that does a job for you by itself. Some agents can write a whole app. You say what you want, and they write the code.

But an agent does not know you. It has never seen how you build.

So we asked a simple question: **how do you get a helper that builds your way, without teaching it every time?**

We looked at the usual ways. Each one has a problem.

| The usual way | The problem |
| --- | --- |
| Type your rules for every new project | Next week, it has forgotten. You type them again |
| Write all your rules in one big file | You have to remember every rule yourself, and keep the file up to date |
| Take what the agent gives you | It works, but it looks like everyone else's app |

Your past projects already show how you build. The tools you pick, how you name things, how your pages look. What is missing is a helper that reads them.

That is what we built.

## How CAD solves it

| | You | CAD |
| --- | --- | --- |
| **1** | Choose projects you are proud of on GitHub | Reads them. It never changes them |
| **2** | Look at the rules it found | Shows where each rule came from. You can correct or remove any of them |
| **3** | Type one sentence | Opens your closest past projects and your own written guides, and makes a plan |
| **4** | Close the page if you want | Keeps working. It writes the app, tests it, opens it in a browser and fixes what it finds |
| **5** | Open your app | Gives you a report that says what works and what is missing |

Here is the same thing as a picture:

```mermaid
%%{init: {"theme": "base", "themeVariables": {"actorBkg": "#0b6b4f", "actorBorder": "#0b6b4f", "actorTextColor": "#ffffff", "actorLineColor": "#4f9f86", "signalColor": "#0b6b4f", "signalTextColor": "#0b6b4f", "noteBkgColor": "#e2f1ea", "noteBorderColor": "#4f9f86", "noteTextColor": "#111a16", "sequenceNumberColor": "#ffffff"}}}%%
sequenceDiagram
  autonumber
  participant Y as You
  participant C as CAD
  participant G as Your GitHub projects
  participant W as Your workspace
  Y->>C: Learn from these projects
  C->>G: Reads them
  C-->>Y: Here are your rules
  Y->>C: Build a booking app for a barber shop
  C->>G: Opens your closest projects
  C->>W: Writes the code and runs the tests
  C->>W: Opens the app in a browser
  Note over C,W: Finds a problem, fixes it, looks again
  C-->>Y: Your app is ready. Here is the report
```

### How it learns

- **Habits.** CAD counts what your projects share, in plain code. At least two projects must show a habit before it becomes a rule.
- **Rules you wrote yourself.** If a project has a guide, CAD picks rules from it. Each one needs an exact quote, and CAD checks that the quote is really in the file. No match, no rule.
- **Your guides.** When it builds, CAD opens your own written guides and skills in full.

This is how CAD shows where a rule came from. On the left is the rule. On the right is the line in our own project that taught it.

<img src=".github/images/rules.jpg" width="100%" alt="Four rules on the left. On the right, the file and the line in an earlier project where CAD learned the chosen rule.">

### How it checks itself

Before CAD says "done", it does these:

1. It writes tests for the logic that matters, and runs them.
2. It opens the app in a real browser, as a phone and as a wide screen.
3. It measures the page: words that are hard to read, text that is cut off, links that lead nowhere.
4. It compares the work with every one of your rules, and the page with your own earlier pages.

The last check is not left to the AI model. While the newest changes are unchecked, CAD sends the model back to work.

If something still fails after four rounds, CAD stops and the report says what is left.

## A real example

On 31 December 2026 we typed one sentence: **"Build a booking app for a barber shop"**. This is what happened.

| What | Result |
| --- | --- |
| Time | 33 minutes, from the sentence to the report |
| Steps in the plan | 8 |
| What it learned from | 47 rules from our earlier projects |
| Tests | It wrote 13. Some failed at first. CAD fixed the cause, and all 13 passed |
| After that | We asked for changes five times, in the same chat. They took between 6 and 14 minutes each |
| A problem it found by itself | During the fourth change, its browser check saw that "No account needed." was hard to read on a phone. CAD worked on it until the check found nothing more |

<img src=".github/images/made.jpg" width="100%" alt="The barber shop app CAD built. A drawn street with a red barber shop, a barber chair and a white booking panel with five services and prices.">

CAD drew the street too. Here is a real booking on a phone. You pick a service, a day and a time, write your name and get a reference. After that, 10:00 was gone for the next person.

<img src=".github/images/booking.jpg" width="100%" alt="Four phone screens of the barber app: choose a service, pick a day and a time, write a name, and the booking reference.">

It did not work the first time. We tried the same sentence many times and changed CAD after each try. [Here is every test build, also the bad ones](docs/ROADMAP.md).

## Our guiding principles

Six rules guide every part of CAD. For each one you can see where the product keeps it.

| We believe | How CAD keeps it | See it yourself |
| --- | --- | --- |
| **Learn from work, not from a form** | The first step is choosing projects, not filling in settings | [Step 2](#step-2-show-cad-your-projects) |
| **Every rule has a source** | A rule names the project, and the file when it was written down | Open **Your rules** |
| **You have the last word** | You can keep, correct or remove any rule, and write your own | [Step 3](#step-3-check-your-rules) |
| **Look before you say done** | CAD cannot finish while its newest changes are unchecked | [Decisions 12 and 14](docs/DECISIONS.md) |
| **Keep keys away from code** | The computer that runs the new app has no keys on it | [Security](docs/SECURITY.md) |
| **Say only what is true** | Each check shows its real command and output. We write down the limits too | The **Checks** tab of a project |

## Who it is for

People who build one project after another on their own.

- **Solo builders** with many ideas.
- **Hackathon builders** who need a tested first version fast.
- **Freelancers** who want each client project to start like their best one.
- **Designers who code** and want new work to carry their taste.

You need a few finished public projects on GitHub, because CAD learns from those. If you have none, you can write your rules yourself.

CAD starts new projects. It does not work inside a big project you already have.

## How to use it

You need a web browser and a GitHub account. It is free.

### Step 1. Sign in

1. Open [cad-b747v.sprites.app](https://cad-b747v.sprites.app) and press **Sign in**.
2. Press **Continue with GitHub**. If you are new, the same button makes your account.

CAD sees your public profile and nothing else. It cannot change anything on GitHub.

<img src=".github/images/sign-in.jpg" width="100%" alt="The sign in page, with the button Continue with GitHub.">

### Step 2. Show CAD your projects

1. Press **Learn from my GitHub**. Your GitHub name is already there. Press **Show public repositories** if you want another one.
2. Choose up to 12 projects you are proud of. Two or more are best, because a habit must show up twice.
3. Press the button under the list, like **Learn from 4 repositories**. You can close the page while CAD reads.

<img src=".github/images/learn.jpg" width="100%" alt="The page Learn from GitHub, with four projects chosen from a list.">

### Step 3. Check your rules

Open **Your rules**. Each one says what CAD learned and where.

| What you want to do | Press |
| --- | --- |
| Say that a rule is right | **Keep** |
| Change the words | **Correct** |
| Throw it away | **Remove**. Press **Undo** if you did not mean it |
| Add one CAD did not find | **Write a rule yourself** |

CAD follows these rules when it builds. Two minutes here make the next app better.

### Step 4. Say what you want

1. Open **Build**. Type one sentence, like "Build a booking app for a barber shop".
2. If you have a picture of how it should look, add it. You can add up to four.
3. Press **Build it**.

You see the plan, and each step gets a tick when it is done. You can close the page. CAD keeps going.

<img src=".github/images/build.jpg" width="100%" alt="CAD building the barber app: five of eight steps are done, and a drawing of a house goes up beside the plan.">

### Step 5. Look at the result

Open **Projects** and choose your app. You find these tabs:

| Tab | What is in it |
| --- | --- |
| **Plan** | Every step, and what came of it |
| **Files** | The code CAD wrote, and how many of your rules each file follows |
| **Checks** | Every command it ran, with the real output, also when it failed |
| **Talks** | What you and CAD said |
| **Share** | Makes a link to the project page that anyone can open. You can stop it at any time |

Want something different? Press **Ask for a change** and say it in plain words.

### If something does not work

| You see | Do this |
| --- | --- |
| CAD has no free workspace right now | The Fly.io plan is full. Your rules are saved. Try again later |
| You have used your 2 new projects for today | Wait until 24 hours have passed. You can still ask for changes in the projects you have |
| You did not finish on GitHub, so nothing changed | Press **Continue with GitHub** again |
| GitHub refused, or the hourly limit is used up | Wait an hour and try again |
| There are no repositories to learn from here | Check the GitHub name. CAD sees only public projects |
| CAD stopped before it was finished | Tell it to continue. It goes on from the last step |
| The new app does not open for you | See [what it cannot do yet](#what-it-cannot-do-yet) |

Still stuck? [Ask us](#contact-us).

## Is it safe?

| Question | Answer |
| --- | --- |
| Can CAD change my projects on GitHub? | No. It can only read |
| Does it keep my code? | No. It keeps the rules and links to where it found them. What it reads goes to the AI model for that job |
| Can it read my `.env` files? | CAD refuses to open files that usually hold keys |
| Can the code it writes steal a key? | It runs on a separate computer with no keys on it |
| Can other people see my projects? | Only the ones you share. You can stop sharing |

[More about safety, and what is not perfect yet](docs/SECURITY.md)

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

| Part | What it does |
| --- | --- |
| **CAD's own Sprite** | Runs the website, the agent and the database. It stays awake while there is work. If it restarts, the work goes on where it stopped |
| **Your Sprite** | Where CAD writes, tests and runs your apps. Each person gets their own |
| **The GitHub connector** | Reads the projects you choose |
| **The Z.ai connector** | Gives CAD the models that plan, write code and look at pictures |

## What it cannot do yet

- **Open the app to everyone.** An app CAD builds opens only for people in our Fly.io organisation. The project page, with pictures, files and test results, can be shared with anyone.
- **Put code on GitHub or publish it.** You find the files on the project page.
- **Serve many people at once.** Each person needs their own Sprite, and our plan has room for a few. CAD says so when it is full.
- **Read your private projects.** It sees public ones only. The owner of a CAD can connect their own.
- **Build big apps in one go.** It builds one main thing that works, and says what is missing.

There is a limit of 2 new projects and 20 messages a day for each person, and a total for everyone.

## Words to know

| Word | What it means |
| --- | --- |
| AI agent | A program that does a job for you by itself, with the help of an AI model |
| Rule | One short sentence about how you build, like "Install packages with npm" |
| Source | The project, file and line where CAD learned a rule |
| Sprite | A small computer in the cloud, made by Fly.io |
| Workspace | Your own Sprite, where CAD builds your apps |
| Connector | A safe door to another service. It holds the key, so CAD does not |
| Repository | A project folder on GitHub |
| Skill | A guide you wrote that tells an agent how to do one kind of work |

## For developers

You need Node 22 or later and a key for a model provider.

```bash
git clone https://github.com/tweetbysobur/CAD.git
cd CAD
npm install
cp .env.example .env.local   # then add your key
npm run dev                  # http://localhost:8080
npm run typecheck && npm test
```

With only a model key you can sign in and talk to CAD. To learn, it needs a GitHub address. To build, it needs a Fly.io key. [`.env.example`](.env.example) explains every setting.

**To run CAD on your own Sprite,** connect GitHub and Z.ai to it, copy this repository there and run `scripts/sprite-setup.sh`. The first account becomes the owner, so create it before you share the address.

| Folder | What is in it |
| --- | --- |
| [`src/lib/agent/`](src/lib/agent) | The agent: how it works through a job, its tools, and how it checks itself |
| [`src/lib/learn/`](src/lib/learn) | Learning from GitHub, and opening past projects and skills during a build |
| [`src/lib/model/`](src/lib/model) | One way to call any model, with retry and a second choice |
| [`src/app/`](src/app), [`src/components/`](src/components) | The website, made with Next.js and Tailwind |
| [`scripts/scene.mjs`](scripts/scene.mjs) | The drawing tool. It turns a list of solid shapes into a printed scene |
| [`test/`](test) | The tests. They also try to open another person's data, and must fail |

| Read more | What it answers |
| --- | --- |
| [Architecture](docs/ARCHITECTURE.md) | Which part does what, and what happens in a run |
| [Decisions](docs/DECISIONS.md) | Why it is built this way |
| [Integrations](docs/INTEGRATIONS.md) | How learning, building and the connectors work |
| [Security](docs/SECURITY.md) | What is protected, and the known limits |
| [Database](docs/DATABASE.md) | What is stored |
| [Test builds](docs/ROADMAP.md) | Every try, and what it changed |
| [Product requirements](docs/PRD.md) | What we set out to build |
| [Demo script](docs/DEMO.md) | What the demo video shows and says |

The print style of the art follows [RUA](https://github.com/tweetbysobur/RUA), an earlier project of ours. No RUA code is used.

## Contact us

- **X:** [@tweetbysobur](https://x.com/tweetbysobur)
- **Telegram:** [tweetbysobur](https://t.me/tweetbysobur)
- **Email:** [tweetbysobur@gmail.com](mailto:tweetbysobur@gmail.com)

Found a bug? [Open an issue](https://github.com/tweetbysobur/CAD/issues). Never send anyone your keys or `.env` files.
