# QBE Insurance

QBE Insurance is a React and TypeScript application managed with npm workspaces.
The web application uses sample data and browser localStorage.
The application has no backend, authentication or database.

## Repository structure

- `@qbe/web` is the Vite application, including record screens, sample data and the storage boundary.
- `@qbe/ui` is the shared React component package.
- [COMPONENTS.md](/Users/jaydonchong/repos/policySystem/packages/ui/COMPONENTS.md) documents the available shared components and their props.

## Shared components

Before creating any new component, read [COMPONENTS.md](/Users/jaydonchong/repos/policySystem/packages/ui/COMPONENTS.md).
Reuse or extend an existing component when its behavior fits.
Update the registry when shared components or their public props change.
Follow the component folder and stylesheet convention in the [UI README](/Users/jaydonchong/repos/policySystem/packages/ui/README.md).

## Running and checking the app

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite.
Run the following checks before completing changes.

```sh
npm run format:verify
npm run lint:verify
npm run typecheck:verify
npm test
npm run build
```

Keep sample data separate from shared components.
Keep browser persistence behind the application storage boundary.

## Dashboard filters and drill-downs

Before implementing a dashboard filter or drill-down, check that the destination resource table has an editable control for every filter the dashboard uses.
If any control is missing, explain the missing filters and ask for confirmation on how to handle them before continuing.
Wait for the user's decision before implementing the affected dashboard or drill-down.
