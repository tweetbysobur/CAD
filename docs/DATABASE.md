# Database

Postgres 17 dialect, run in the app's own process by PGlite. The files sit on the Sprite's durable disk. Migrations in `migrations/` run in order at start, each in one transaction.

| Table | Holds |
| --- | --- |
| `users`, `sessions` | Accounts. Passwords are scrypt hashes. Only the hash of a session token is stored |
| `rules` | What CAD knows: category, kind, statement, confidence, evidence |
| `learnings`, `dismissed_signals` | Readings of repositories, and learned rules the person removed |
| `projects`, `tasks` | Projects and their plans |
| `conversations`, `messages` | What was said, including tool calls and results |
| `runs`, `run_events` | Each instruction being carried out, and its log |
| `project_files` | The text files CAD wrote, and the rules behind each |
| `projects.share_key`, `projects.public_repos` | Set while a project is shared: the key in its link, and the sources that may be shown |
| `project_pictures` | The latest phone and wide screen picture of each app |
| `commands` | Every command run for a project, with its exit code and output |
| `usage_records` | Tokens by provider, model and job |
| `audit_logs` | Sign-ins and rule changes |

Every table a person owns has `user_id` or belongs to a row that has it. Foreign keys on `(id, user_id)` stop a rule, task or run from pointing at another person's project. A partial unique index allows one active run per conversation.

## Entities considered and left out for now
- UserProfiles, Skills, UserPreferences, Memories, MemorySources: all are `rules` with a category and evidence.
- ModelProviders, ModelConfigurations: settings, not data.
- ProjectDocuments, TaskExecutions, ExecutionLogs: covered by `project_files` and `commands`.
- ConnectedAccounts: needed when other people connect their own GitHub.
- TelegramConnections, Permissions: later phases.
