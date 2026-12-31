# Decisions

1. **One app, no separate services.** Screens, API and agent share one process. Less to break in the time there is.
2. **PGlite instead of a Postgres server.** It is Postgres in the app's process, on the Sprite's durable disk. SQL and migrations move to a server unchanged. The limit is one process at a time.
3. **Runs write events to the database, and pages read them.** That is what lets a person close the page.
4. **Rules are one table.** Kind, confidence and evidence tell stated from observed. Skills and preferences are categories.
5. **Postgres word search first, vectors later.** It works with no other service. Pinecone comes when rules number in the hundreds or words stop matching.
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
