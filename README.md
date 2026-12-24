# QBE Insurance

React application for insurance operations.
The application uses browser storage for changes and ships with replaceable sample data.
The application has no backend, authentication, or database.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite.
Use **Reset sample data** to restore the original records in the current browser.

## Workspace

| Workspace     | Purpose                                                            |
| ------------- | ------------------------------------------------------------------ |
| `apps/web`    | Vite application, record screens, sample data, and browser storage |
| `packages/ui` | Shared controlled React components and design tokens               |

See the [UI package README](/Users/jaydonchong/repos/policySystem/packages/ui/README.md) for component organization and styling conventions.

Sample records and chart values live in `apps/web/src/data/seed.ts`.
The storage boundary lives in `apps/web/src/data/storage.ts` and can be replaced with an API client when a backend is introduced.
The sample dashboard uses 17 December 2026 as its reference date so expiry counts remain reproducible.
Uploaded documents are stored in browser storage with a 1 MB per-file limit.
Sample documents contain metadata only.

## Checks

```sh
npm run format:verify
npm run lint:verify
npm run typecheck:verify
npm test
npm run build
```

The pre-commit hook formats and lints staged files.
CI runs the full checks with the committed lockfile.
