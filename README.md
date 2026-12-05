# FamilyShop

A retail management prototype with routes for sales, inventory, credit, expenses, reports, notifications, and shop settings. The project uses TanStack Start and Supabase. Ethiopian-calendar support is a project goal; verify date handling in the flows you plan to use.

## Run locally

1. Run `npm install`.
2. Copy [.env.example](.env.example) to `.env.local` and configure a test Supabase project with a browser-safe publishable key. Do not use a service-role key in a `VITE_` variable.
3. Run `npm run dev`.

`npm run lint` checks source style and `npm run build` builds the app. Test one complete inventory-to-sale workflow with sample records before relying on it.

- [Application routes](src/routes)
- [App shell](src/components/layout/AppShell.tsx)
- [Package scripts](package.json)
