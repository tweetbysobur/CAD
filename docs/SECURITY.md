# Security

## In place
- scrypt password hashes, a lock after 8 failed sign-ins in 15 minutes, and the same work for unknown emails.
- Session cookies are HttpOnly, SameSite Lax and Secure in production.
- API routes that change something check the origin. Forms use Next.js server actions, which do the same.
- Every query is limited to the signed-in person. Tests try to cross that line.
- New people join with GitHub, once the owner has turned it on at `/account`. CAD asks for no permissions, reads the public profile, and does not keep the key GitHub gives it. State and PKCE tie each answer to the browser that asked. Until then, or when `CAD_SIGNUP_CODE` is set, people join with an email and password.
- GitHub makes the sign-in app and hands its secret straight to the server. It is stored in `github-app.json` beside the database, as plain text that only the server's own user can read.
- A GitHub account opens only the CAD account it is connected to. A matching email is never enough.
- Anyone can sign up. In 24 hours a person can start 2 new projects, send 20 messages and learn 3 times, and there is a total for everyone. At most 40 accounts an hour can be made. The owner has no daily limit. `.env.example` has the settings, and `CAD_SIGNUP_CODE` closes sign-up.
- 60 instructions an hour for each person, the owner too.
- Model errors go to the server log. The screen gets a short reason.
- Tool input is checked against a schema. Each tool has a time limit.
- Rules and tool results are marked to the model as information, not instructions.
- The connected GitHub account serves only the first account of this CAD. Everyone else can read public repositories of a username. The server checks names from the browser against that list.
- The first account is the owner. Create it before the address becomes public.
- Commands run only in workspace Sprites. These hold no keys, belong to one person, and reach only the npm registry and Google Fonts.
- The key that makes workspaces works only on Sprites named `build-`, allows five of them and expires after 30 days. It stays on CAD's own Sprite.
- Workspace Sprites must never have a name that starts with `cad`. The connectors admit that prefix, and the GitHub one can write.
- CAD has no tool that pushes, deploys or sends anything.
- During a build CAD can open files only in the repositories the person chose to learn from. It refuses files that usually hold keys, such as `.env`. What it reads goes to the model provider for that build, and CAD does not keep it when the build ends.
- Pictures a person attaches are made anew on the server, so nothing but the picture stays. They are stored with the conversation, shown only to that person, and sent to the model provider to be looked at.

## Known limits
- Anyone can lock an email for 15 minutes by guessing its password wrong 8 times.
- No password reset yet. A person who connected GitHub can sign in with that.
- Until GitHub sign-in is on, emails are not verified. With it on, a person with several GitHub accounts can still make several CAD accounts. The totals for everyone hold the cost. They also mean that one person can use up the day for others.
- Prompt wording alone does not stop prompt injection. The limits are in the tools and the workspace.
- A shared project page can be read by anyone with its link. The link has a random 12 character key, and stops working when the owner stops sharing. When the owner shares, CAD asks GitHub which source repositories are public, and shows sources from only those. Rule texts, files and command results are shown as they are, so they can still mention something private. The owner has to read the page first.
- All projects of one person share a workspace, so one project can read another of the same person.
- One app at a time runs in a workspace. Starting another replaces it.
