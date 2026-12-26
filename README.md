# ListBud

**A household expense and bill tracker that works offline, for the browser and Android.**

ListBud helps a family record what it spends, keep track of monthly bills, keep photos of receipts, and see what is due next. Everything is saved on the device first, so no screen waits for the internet. The app is in English and Filipino, and amounts are in Philippine pesos.

> **Status: in development.** 59 of the items in the [build plan](context/build-plan.md) are done. The [progress tracker](context/progress-tracker.md) has the details.

## What works now

- **Bills:** add, edit and end bills, repeat them, record full or part payments, and see each one as Paid, Upcoming, Due soon or Overdue.
- **Expenses:** add, edit, search and filter, with totals by day.
- **Receipts:** take, choose or drop a photo or a PDF, and link it to a new expense, a bill or a payment. Photos are made smaller, and their GPS position is removed.
- **Reports:** what each month cost, by category, with the trend of a category and the usage of electricity and water.
- **Wide screens:** a sidebar and a dashboard, tables for bills and expenses, and records and Ask that open beside their list. A month of expenses can be typed without the mouse.
- **Budgets:** a monthly limit for a category or for all spending, and what is left of it.
- **Export:** a spreadsheet (CSV) of any dates, and a backup file that can be restored into an empty household.
- **Reminders:** Android notifications before a bill is due, at a time that you choose. In a browser they show inside the app.
- **Ask:** type a question such as "When is my electricity bill due?" in English or Filipino. Common questions are answered from your own records, without a connection. A sentence such as "Bought groceries for 640 today" fills in the form, and you save it.
- **Offline:** records and photos stay on the device.
- **Reading settings:** larger text, less motion, English or Filipino.

## Planned

- Accounts, a shared household and sync, with Supabase.
- Online Ask is deferred. Version 1 keeps questions and answers on the device, including after email sign-in.

## Built with

React, TypeScript, Vite, Tailwind CSS, TanStack Router and Query, Dexie (IndexedDB), XState and Capacitor, in a Bun and Turborepo monorepo.

## Run it

You need [Bun](https://bun.sh) 1.4 or newer and Node.js 24 or newer.

```sh
bun install
bun run dev
```

Then open `http://localhost:5173`. This version uses an invented sample household.

| Command | What it does |
|---|---|
| `bun run test` | Unit and screen tests |
| `bun run e2e` | Offline tests in Chrome, on a build |
| `bun run typecheck` | TypeScript |
| `bun run lint` | Lint and format check |
| `bun run check:deps` | Which package may use which |
| `bun run android:run` | Build and open on a connected Android phone. Needs Android Studio |

## Public demo

[Try ListBud with fictional records](https://listbud-demo.vercel.app). Reloading restores the sample household. Use made-up information only. Accounts and sync are disabled.

Run `bun run build:demo` for this version. To update the demo, copy only the contents of `apps/web/node_modules/.cache/listbud-demo` and `infra/vercel-demo/vercel.json` to an empty folder. Deploy that folder as a static site to the existing `listbud-demo` project on Vercel Hobby. Keep the release on a separate origin.

## Release

Put these in `apps/web/.env.local`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` and `VITE_CONTACT_EMAIL`. The version is in `apps/web/package.json`. `versionCode` in `apps/web/android/app/build.gradle` goes up by one with every APK that leaves the team.

**APK.** Make the signing key once, and keep two copies in different places. Without it there are no more updates for people who have the app.

```sh
keytool -genkeypair -keystore listbud.jks -alias listbud -keyalg RSA -keysize 4096 -validity 10000
```

Then write `apps/web/android/keystore.properties`. Git ignores both files.

```properties
storeFile=C:/safe/place/listbud.jks
storePassword=...
keyAlias=listbud
keyPassword=...
```

`bun run release:android` builds the signed APK. It needs `JAVA_HOME` (Java 21) and `ANDROID_HOME`.

**Browser version.** `bun run release:web` makes `apps/web/dist`. Put it on a host with HTTPS that answers every unknown path with `index.html`.

The release gates are at the end of [the build plan](context/build-plan.md).

## Where things are

| Folder | What is in it |
|---|---|
| `apps/web` | The app, and its Android project |
| `packages` | Shared parts: UI, records, money and date rules, receipts, camera and files, languages |
| `context` | Product overview, architecture, design rules, build plan and progress |

New to the project? Start with [AGENTS.md](AGENTS.md). Work happens on `dev`. `main` is for releases.

## Credits

[DESIGN.md](DESIGN.md) is a third-party design analysis by [getdesign.md](https://getdesign.md), under its own [license](https://getdesign.md/license). ListBud is not affiliated with CircleCI.
