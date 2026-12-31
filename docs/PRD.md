# Product requirements

## Problem
People who build products repeat the same instructions to AI tools: stack, naming, structure, design taste, how they document. The tool understands the task but not the person.

## Product
CAD learns how one person works, keeps it as rules with sources, and uses them to plan and build. "Your workflow. Your way of building."

## Who it is for
People who build one project after another on their own: solo builders, hackathon builders, freelancers, and designers who code. They have a few finished projects on GitHub with a way of working that is theirs.

Not yet: people with no finished project to learn from, and teams that need work inside a large existing codebase.

## Hack-mas version
1. A person signs in and CAD is their own agent, with no other AI app needed.
2. They connect GitHub and choose repositories to learn from.
3. CAD lists how they work. Every rule links to the files it came from.
4. They correct what is wrong.
5. They describe an idea. CAD writes the documents, builds the app in its own Sprite, runs the checks and reports the real results.

## Requirements
- A rule is one of: stated, observed, inferred, project, temporary. One sighting never becomes a standing preference.
- What the person said outranks what CAD observed.
- Only rules that bear on the request go to the model. The screen shows which ones.
- Work continues when the page is closed.
- CAD never reports a file, command or test that did not happen.
- One person can never read another person's data.

## Not in this version
Figma, Telegram, MCP, deployment to production, team accounts.
