# CLAUDE.md

TTSBot: Discord TTS bot (TypeScript, Node.js) with an optional local card server (`server/`, Python).
See README.md for setup, commands and environment variables.

## Shared rules

- Storage follows [docker_dev_conventions / DB 규칙 v1](https://github.com/JonPark0/docker_dev_conventions/blob/main/docs/database.md)
  where it applies: no database; state (`store.json`) lives in the host folder `./data`, never in a named volume.
- If a database is ever added, follow that document (service `db`, `./data/db`, `POSTGRES_*`, `db/migrations`).
- Backups are not in this repo: the server's `~/site-backup/backup.sh` covers server state.
