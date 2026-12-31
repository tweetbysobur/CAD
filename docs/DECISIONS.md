# Decisions

1. **One app, no separate services.** Screens, API and agent share one process. Less to break in the time there is.
2. **PGlite instead of a Postgres server.** It is Postgres in the app's process, on the Sprite's durable disk. SQL and migrations move to a server unchanged. The limit is one process at a time.
3. **Runs write events to the database, and pages read them.** That is what lets a person close the page.
4. **Rules are one table.** Kind, confidence and evidence tell stated from observed. Skills and preferences are categories.
5. **Rules are found with Postgres word search.** It works with no other service.
6. **Our own small model gateway.** The OpenAI style endpoint is widely offered, and a connector address drops in as a base URL.
7. **Green, white and halftone.** The green is a cutting mat. The mascot is a drafting compass that walks and draws, and its face is the logo. The print style follows RUA. The colour does not, because gold is RUA's.
8. **The checks are in the tools, not only in the instructions.** The first full build failed after 90 turns, mostly on damaged files. Telling the model to be careful would not fix that. A syntax check on every write does.
9. **One file for each write.** A list of files in one call came back malformed too often.
10. **CAD opens real past projects before it designs.** Rules alone gave correct but plain apps. A short rule cannot carry how a hero is composed or how a table looks, and the file can.
11. **The street is the product.** Each house is a finished project, all in one style. The compass draws the next one, and it rises with the finished steps. There is one light theme, because the drawing is made for it.
12. **CAD must see.** The building model reads only text, and it drew a chair like a stick figure without knowing. A second model looks at every drawing and at the finished page, beside the person's own work.
13. **Pictures are drawn from solid shapes, not by hand.** A text model is good at saying where a box stands and bad at drawing curves. The tool does light, shadow and print.
14. **The run cannot end before the rules are checked.** A separate call that did not write the code goes through every rule. After four rounds CAD stops and says what is left.
15. **Work that is judged needs an end.** A strict judge always finds one more thing. One build drew the same street thirteen times and had finished none of its nine steps. Now the app comes first, the judge gives a score and remembers what it asked for, and each picture has a fixed number of tries.
16. **Work goes on without anyone.** A restart used to end a build and ask the person to send it again. Now the server picks up every open run when it starts, from its last stored step. After three restarts it gives up and says so.
17. **Code is written with high effort.** With low effort, 5 of 12 test files from GLM-5.4 came back damaged. With high effort none of 12 did. Each damaged file costs a rewrite, so the slower setting is meant to save time.
18. **Measured faults outweigh opinions.** A build kept its booking form cut off on phones, because the panel hid the overflow. Content that is cut off now fails the check whatever the design score.
19. **No picture was ever saved in full size.** The command got an empty last argument, the workspace refused it, and CAD read the empty answer as success. A refused command is an error now.
20. **The check once emptied a good page.** Rules learned from finished brands ("use the real logo", "no invented data") made CAD take away its own drawing and the shop's starting services. The judge now reads a rule for its purpose. The page judge answers five plain questions first, and one "no" keeps the page from passing. Tried on real pictures: RUA gets 9, the emptied barber page 4, where it had 8.
21. **Ready things for drawings.** CAD cannot see while it writes a scene, so shops and chairs made from raw boxes came out crude. The tool now has 14 things in true size, one scene that works and its camera for wide and tall. CAD changes the things and the colours.
22. **A tried first screen.** The first screen of an app starts from a layout that was looked at on a wide screen and a phone. What the person sent and their own work still come first.
23. **The person's skills were never read.** The GitHub reader skipped the folders of agents, and the written skills live there. CAD built from one-line rules alone. Now it lists the skills, opens the ones that fit whole, always adds the general guides, and refuses to write a file before that. The page judge reads them too. Their text is not stored.
24. **A damaged file is taken out of sight.** In one build three damaged versions of the same file came after each other, most likely copied from the first. The model now sees only that the version was damaged.
25. **Movement shows a change.** On the front page the scroll draws the next house and puts it up. In the app a picture travels from its card to its project, the menu marker slides, and a finished step gets its tick. Nothing moves on its own, and people who ask for less motion get none.
