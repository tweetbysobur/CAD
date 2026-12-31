# Roadmap

Submission closes 1 January 2027, 23:59 Pacific.

## Audit, 30 December 2026
The repository was empty. Nothing to reuse, no debt.

| Phase | Done when | State |
| --- | --- | --- |
| 0 Foundation documents | Product and architecture are written down | Done |
| 1 Application | A person can register, sign in and use a workspace | Done |
| 2 Agent and model gateway | CAD takes instructions, reasons and uses tools | Done. A run cut short by a restart goes on with one tap, not by itself |
| 3 Learning | CAD reads real repositories and gives traceable rules | Done. Read 8 real repositories and gave 33 rules, each with links |
| 4 Memory | The right rules reach each task | Started: search, correction, source, confidence |
| 5 Execution | CAD runs real commands in a Sprite | Done |
| 6 Building | An idea becomes documents, code and checks | Works for a small app. See the trial builds below |
| 7 Figma, 8 Telegram, 9 more models, 10 MCP, 11 production | | After Hack-mas |

## Trial builds, 30 December 2026
Builds 1 to 4 had the goal "A task management SaaS for small teams". Builds 5 to 7 and 9 were landing pages for a crypto wallet. All were then used in a browser.

| Build | Result | What it changed in CAD |
| --- | --- | --- |
| 1 | Failed after 90 turns, on damaged files | Syntax check on every write, one file for each write, another model |
| 2 | Finished in 9 minutes. Worked, but had no styles | Unread files are not replaced. Styles are checked when the app starts |
| 3 | Finished in 4 minutes. Broke when CAD rebuilt under the running server | The app starts again after each build |
| 4 | Finished in 7 minutes. Adding, moving and reloading tasks work, on desktop and phone | The server log is shown when a start fails |
| 5 | Finished in 2 minutes. The browser check gave no result | The check is sent as a file, and the browser has a font |
| 6 | Finished in 3 minutes. The check found two flaws and CAD fixed them. Plain design | Bolder design rules, and no talk about design on the page |
| 7 | Finished in 4 minutes. A mark and colour of its own. The main button looked like plain text | The check finds such buttons, colliding text, and links that lead nowhere |
| 8 | "Build a task management SaaS". CAD chose an older, unfinished project with a longer goal, whose folder was empty, and wrote the app there in 8 minutes. Sign up, projects, tasks and filters work. A second customer cannot open the first one's project | The check finds fields that touch their labels. A clean up script damaged the app's database, so the app now stops while a command may open it. A conversation now stays in its project, and saved files return when a workspace was replaced |
| 9 | Another wallet page, finished in 7 minutes. Its own mark, pattern and colours. Hint text in the email field was too pale | The check measures hint text |
| 10 | A booking app for a barber shop, from rules alone. Works, with an owner's page. Looked like a red block with a list | CAD opens the person's own projects during a build |
| 11 | The same request. 17 tests pass, booking and cancelling work. It read past projects, but drew its scene like a stick figure and put the form in a bordered box | CAD sees its pages, compares them with the person's own, has a drawing tool, and must pass a check of every rule |

The apps are first versions. None has teams or billing.

## Risks
| Risk | Answer |
| --- | --- |
| Phase 6 does not fit | A small app with real checks beats a large one without. Code freeze 1 January, 18:00 UTC |
| Rules are obvious or wrong | A rule needs two repositories, and links to its files |
| The judge cannot sign in | A public, read only example made from a real run |
| Model cost or limits | Usage is recorded. Fallback provider. Hourly limit |
