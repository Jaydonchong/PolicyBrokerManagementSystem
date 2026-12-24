# UI package

Shared, controlled React components and design system styles for QBE Insurance.

## Component organization

Keep each component's TSX and stylesheet together in its own PascalCase folder under the components directory.
For example, [Select](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/Select/Select.tsx) imports its [stylesheet](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/Select/styles.scss) directly.
Keep component-specific selectors in that stylesheet and use the component's class names to scope them.

The [shared styles](/Users/jaydonchong/repos/policySystem/packages/ui/src/styles.scss) contain only design tokens and reusable design system primitives such as fields, buttons, chips, menus, and tables.
Add styles there only when they are shared primitives.

Export public components and types through the [package entry point](/Users/jaydonchong/repos/policySystem/packages/ui/src/index.ts).
Applications import `@qbe/ui/styles.scss` once at their entry point. Component styles are included through their TSX imports.

## Before adding a component

Read the [component registry](/Users/jaydonchong/repos/policySystem/packages/ui/COMPONENTS.md) and reuse or extend an existing component when it fits.
Update the registry when a public component or its props change.
