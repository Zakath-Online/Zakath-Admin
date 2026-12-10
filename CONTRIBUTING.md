# Contributing to Zakath-Admin

Diwan is an internal tool, but the code is open. Organisation-wide guidance lives in the [Zakath Online contributing guide](https://github.com/Zakath-Online/.github/blob/main/CONTRIBUTING.md).

## Ground rules

- **Every page and action calls `requireAdmin()`** first.
- **Every action that changes something writes an `adminAudit` entry** in the same commit.
- **No access to financial data.** Never add the key-encryption key or code that unwraps data keys.
- **Ids from URLs or forms are checked** (`src/server/ids.ts`) before they become part of a Firestore path.
- **No secrets in the repository.** Local secrets go in `.dev.vars`, which is ignored.

## Development workflow

1. Fork the repository and create a branch.
2. `pnpm install` (Node.js 26, pnpm 12), copy `.dev.vars.example` to `.dev.vars`, run `pnpm emulators` and `pnpm dev`.
3. Make your change with tests, then run `pnpm check`.
4. Commit using [Conventional Commits](https://www.conventionalcommits.org/) and open a pull request against `main`.
