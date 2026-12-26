# Build Plan

The order in which ListBud is built. Each numbered item is one unit of work: one branch, one pull request, one entry in `progress-tracker.md`. Do not start an item until the previous one meets the Definition of Done in `code-standards.md`.

---

## Core Principle

**Full screen UI with sample data first, checked by eye, then logic.** Every item is visible and testable when it is finished: in the component gallery, on a screen in the browser, or on the Android phone. Where an item has no screen, a test shows that it works.

Version 1 (Phases 0 to 12) has one goal: a family can use the app for a full month, on phones and in a browser, with or without a signal.

Three kinds of "logic" exist along the way:

| Kind | Meaning | Example |
|---|---|---|
| **Local logic** | Real behaviour that needs no server | Bill cycles, totals, receipt photos, reminders, offline Ask |
| **Sample logic** | Behaviour simulated behind a real interface | Sample household, mock camera, mock sign-in |
| **Cloud logic** | Needs Supabase | Accounts, sync, sharing, online Ask |

Each item below lists **UI**, then **Logic** with the kind marked.

---

## Phase Overview

| Phase | Name | Items | Outcome |
|---|---|---|---|
| 0 | Workspace foundation | 01 to 07 | Monorepo runs; the app opens in the browser and on an Android phone |
| 1 | Design system | 08 to 13 | Every shared component in the gallery |
| 2 | Core screens | 14 to 21 | Welcome to settings with sample data |
| 3 | Local data and bill engine | 22 to 26 | The app is useful offline with real records |
| 4 | Receipts | 27 to 31 | Photos captured, attached and found again |
| 5 | Reports, budgets and export | 32 to 35 | The family sees where the money went |
| 6 | Reminders | 36 to 38 | Notifications arrive before due dates |
| 7 | Ask on the device | 39 to 42 | Common questions answered offline |
| 8 | Supabase foundation | 43 to 47 | Tables, access rules, storage, accounts |
| 9 | Sync and sharing | 48 to 53 | Two phones show the same household |
| 10 | Ask online | 54 to 56 | Any question about the records |
| 11 | Wide layout | 57 to 60 | A proper browser version |
| 12 | Release | 61 to 65 | Sample story, screenshots, device checks, signed APK |
| 13 to 16 | After version 1 | 66 to 75 | Receipt reading, iOS, app lock, extras |

---

## Phase Checkpoints

At the end of each phase, show the team a short demo. A phase is not finished until its checkpoint works on an Android phone, except where noted.

| Phase | Checkpoint demo | Who should see it |
|---|---|---|
| 0 | App icon opens on the phone; the check screen takes a photo, writes a file and shows a test notification | Whole team |
| 1 | Gallery on the phone in both languages, normal and larger text | Whole team; compare with `DESIGN.md` |
| 2 | Tap through every screen with the sample household | Whole team, plus one parent who pays bills |
| 3 | Airplane mode on: add a bill, record a payment, close the app, reopen it | Adviser |
| 4 | Photograph a real receipt and find it again a day later | Whole team |
| 5 | Compare the app's month total with a total added up by hand | Whole team |
| 6 | A reminder arrives on a locked phone and opens the right bill | Adviser |
| 7 | Ask the ten questions in item 40 with airplane mode on | One parent who pays bills |
| 8 | Access tests pass; a stranger's account sees nothing | Adviser |
| 9 | Two phones: one records a payment offline, both agree a minute after reconnecting | Adviser |
| 10 | Ask five questions nobody wrote rules for | Whole team |
| 11 | Do a month of expenses in the browser with the keyboard only | Whole team |
| 12 | A family outside the team uses the APK for a week | Adviser |

### Dependencies worth knowing

- Items 22 and 23 (database, bill engine) block everything from item 25 on.
- Item 24 (ledger) must exist before reports, budgets and Ask, because all of them use the same totals.
- Item 27 (images and files) blocks 28 to 31.
- Items 43 to 47 can be built by a second person while Phases 4 to 7 continue.
- Item 45 (access rules) must be finished before any real family's data goes to the cloud.
- Item 53 (sharing) depends on 48 to 52.
- Phase 10 depends on 41 (Ask screens) and 47 (accounts).

### Suggested split for a small team

| Person | Focus |
|---|---|
| Member A | Phases 0, 3, 8, 9 (data, engine, Supabase, sync) |
| Member B | Phases 1, 2, 5, 11 (design system, screens, reports, wide layout) |
| Member C | Phases 4, 6, 7, 10 (receipts, reminders, Ask), Filipino copy, device checks |

One person building alone follows the numbers.

---

## Phase 0: Workspace Foundation

### 01 Monorepo scaffold

**UI:** none.

**Logic (local):**
- Create the folder structure from `architecture.md` with empty packages that each have `package.json`, `src/index.ts` and a typecheck script.
- Root `package.json` with Bun workspaces and the scripts from `library-docs.md`.
- `turbo.json`, `bunfig.toml`, `.gitignore` (node_modules, dist, `.env*`, Android build output).
- Copy the context files into `context/`, and `AGENTS.md` and `DESIGN.md` into the root. Keep the header of `DESIGN.md`.
- Write `PRODUCT.md`: one page taken from `project-overview.md`, for Impeccable.

**Done when:** `bun install` succeeds and `bun run typecheck` passes on empty packages.

---

### 02 Tooling

**Logic (local):**
- `tooling/typescript` with `base.json` and `react.json`; `tooling/vitest` shared config; `biome.json` at the root.
- `infra/scripts/check-deps.ts`: reads every workspace manifest and import, and fails on edges the graph in `architecture.md` does not allow.
- Install Impeccable for the coding agents in use and record the two font exceptions from `ui-rules.md`.
- Record pinned versions in `progress-tracker.md`.

**Done when:** `bun run lint`, `typecheck`, `test` (with one sample test) and `check:deps` pass.

---

### 03 Web app shell (browser)

**UI:** a plain page that says "ListBud" and "₱2,450.75" on the canvas colour.

**Logic (local):**
- Vite config from `library-docs.md` with React, Tailwind v4, the TanStack Router plugin and the PWA plugin.
- Providers in `main.tsx` in the order given in `architecture.md`, with placeholder implementations.
- `VITE_DATA_MODE` and `VITE_DEVICE_MODE` handling.

**Done when:** `bun run dev` shows the page at `localhost:5173`, and a production build opens again with the network off.

---

### 04 Capacitor Android shell and device check screen

**UI:** a temporary `/dev/device` screen with buttons: take a photo, choose a photo, write and read a file, show a notification in 10 seconds, show the network state.

**Logic (local):**
- `capacitor.config.ts`, `npx cap add android`, plugins from `library-docs.md`.
- Manifest settings from `library-docs.md`: no backup, notification permission.
- `@listbud/device` with `native`, `web` and `mock` adapters.
- Handle a photo that arrives after Android closed the app.

**Done when:** every button works on a physical phone. Record the phone model and Android version in `progress-tracker.md`.

---

### 05 Tokens, fonts and base styles

**UI:** a `/dev/tokens` page: every colour with its name, the type scale, radii, the shadow, navy samples, and "₱1,234,567.89" in all three fonts.

**Logic (local):** `tokens.css`, `shadcn.css`, `fonts.css`, `base.css`, `globals.css`, `tokens.ts` and `cn.ts` exactly as in `ui-tokens.md`; `@source` lines; larger text and reduced motion attributes.

**Done when:** the page matches `DESIGN.md` on the phone and in the browser; the ₱ sign comes from the right font with the network off; `bg-gray-100` produces no CSS.

---

### 06 Domain schemas and sample data

**UI:** none.

**Logic (local):**
- `@listbud/domain`: schemas from `architecture.md`, `Result`, `AppError`, `newId()`, money and date helpers, logging, `track()`.
- `@listbud/ledger`: the 16 category definitions and the registry test.
- `@listbud/mocks`: the Reyes household from item 61, first version: 6 bills, 3 months of periods and payments, 60 expenses, 12 invented receipt images.
- `@listbud/data`: repository interfaces and `createSampleRepositories(seed)`.

**Done when:** schema, money and date tests pass, and every sample record passes its schema.

---

### 07 Internationalisation

**Logic (local):**
- `@listbud/i18n` with `en` and `fil`, the namespaces from `architecture.md`, typed keys, `initI18n()`.
- Language from preferences; switch without a reload.

**Done when:** a test page switches language at once and a missing key is a type error.

---

## Phase 1: Design System

### 08 Primitives

**UI:** generate the shadcn primitives listed in `ui-registry.md` and restyle them to the ListBud recipes. One gallery section per primitive with every state.

**Logic (local):** variant maps with `cva`; focus outline on canvas and on navy.

---

### 09 Motion

**UI:** press feedback, sheet and side panel movement, a counting amount, the badge change to Paid. Gallery controls to replay each one.

**Logic (local):** constants in `packages/ui/src/lib/motion.ts`; reduced motion makes every change instant.

---

### 10 Core components

**UI:** the Content components and Forms groups from `ui-registry.md`.

**Logic (local):** `AmountField` parsing and formatting, `DateField`, `RepeatPicker` with the next three dates, spoken forms in `Money`. Tests for each.

---

### 11 Brand, icons and empty states

**UI:** Logo (text version until the team supplies artwork), `MonthWordmark`, `CategoryTile` for all 16 categories, `EmptyState` texts for every list, app icon and notification icon.

---

### 12 Shells and navigation

**UI:** `AppShell`, `StackShell`, `PhotoShell`, `PlainShell`, `TabBar`, `AddButton`, `AddSheet`, `ActionBand`. The wide shell comes in item 57.

**Logic (local):** route layouts, Android back button, unsaved-changes guard, scroll position per tab, safe areas, viewer guard.

---

### 13 Component gallery

**UI:** `/dev/gallery` (M-26) with a section per group, and switches for language, text size and reduced motion.

**Done when:** every built component appears with every state at 360 px, and `npx impeccable detect` on the gallery has no unexplained findings.

---

## Phase 2: Core Screens

All items in this phase use sample repositories. Compositions are in `ui-rules.md`, Screen Specifications.

### 14 Welcome, sign-in and household setup (M-01 to M-03)

**Logic (sample):** any email and password works; "Start on this device" creates a local household; first-launch flag saved.

---

### 15 Home (M-04)

**UI:** all states of `NextDueCard`, bills this month, `StepChart`, latest expenses, `AskField` (opens a placeholder), `MonthWordmark`, and Home for a new household with no records.

**Logic (sample):** picks the most urgent bill; totals from `@listbud/ledger` helpers, simple version.

---

### 16 Bills (M-05)

**UI:** still-to-pay line, filters, month groups, empty and no-match states.

---

### 17 Add or edit bill (M-06)

**Logic (sample):** react-hook-form with the domain schema; errors in both languages; category defaults fill the form.

---

### 18 Bill detail and record payment (M-07, M-08)

**UI:** every status, part-paid, no amount yet, ended bill, viewer.

**Logic (sample):** the payment changes the badge at once, with the motion from item 09.

---

### 19 Expenses and expense detail (M-09, M-11)

**UI:** day groups with totals, search, filters, detail with and without a photo.

---

### 20 Add or edit expense (M-10)

**Done when:** a tester adds an expense from Home in under 15 seconds, and amount, category and Save are visible at 360 by 640 px with the keyboard open.

---

### 21 Settings and categories (M-23, M-19)

**Logic (sample):** language, text size and reduced motion are saved; categories can be hidden, renamed and added.

---

## Phase 3: Local Data and Bill Engine

### 22 Local database and repositories

**Logic (local):** Dexie database, `createLocalRepositories()`, outbox entries written in the same transaction, `navigator.storage.persist()`, tests with `fake-indexeddb`.

**Done when:** the same repository tests pass for sample and local repositories.

---

### 23 Bill cycle engine

**Logic (local):** `dueDatesUntil()`, `billPeriodId()`, `ensureBillPeriods()`, `billStatus()`, editing and ending a bill.

**Done when:** tests cover the 29th to 31st of the month, February in a leap year, weekly bills, an edit with part-paid periods, and midnight in Manila.

---

### 24 Ledger and totals

**Logic (local):** `ledgerEntries()`, month totals, same-days comparison, balance, category totals, budget use.

**Done when:** totals match a household worked out by hand in a spreadsheet, to the centavo.

---

### 25 Screens on local data

**Logic (local):** `VITE_DATA_MODE=local`; every Phase 2 screen reads and writes the database; undo after delete; drafts of unsaved forms.

---

### 26 Offline dry run

**Logic (local):** Playwright flow with the network off: first launch, bill, payment, expense, reload, everything still there. Fix what it finds. Repeat by hand on the phone in airplane mode.

---

## Phase 4: Receipts

### 27 Image pipeline and file store

**Logic (local):** `prepareImage()`, thumbnails, native and browser file stores, clean-up of files without a record, size limits, PDF storage.

**Done when:** a 12-megapixel photo becomes a readable JPEG under 1 MB, and its GPS data is gone.

---

### 28 Capture receipt (M-12)

**UI:** sheet with two choices; file drop on wide screens; permission and failure states.

**Logic (local):** `receiptCaptureMachine`.

---

### 29 Review receipt (M-13)

**UI:** photo on navy, rotate, retake, `LinkSheet`.

**Logic (local):** links to a new expense, a bill, a payment, or saves for later. A failed save keeps the photo.

---

### 30 Receipts (M-14)

**UI:** month groups, tiles in every state, search by name, shop and amount, the "Not linked yet" filter.

---

### 31 Receipt viewer (M-15)

**UI:** zoom, rotate view, linked record, delete with undo.

**Logic (local):** share through the Android share sheet or a browser download.

---

## Phase 5: Reports, Budgets and Export

### 32 Reports (M-16)

**UI:** month picker, fact heading, comparison line, step chart, category bars.

---

### 33 Category trend (M-17)

**UI:** trend for 6 and 12 months; usage and cost per unit for electricity and water; records below.

---

### 34 Budgets (M-18)

**UI:** overall and category budgets, editing in place, bars on Home from 80 percent.

---

### 35 Export (M-25)

**Logic (local):** CSV with safe cells, backup file, restore into an empty household.

**Done when:** the CSV opens correctly in Excel and Google Sheets with ñ and ₱ intact, and a restored backup gives the same totals.

---

## Phase 6: Reminders

### 36 Reminder planner

**Logic (local):** `planReminders()` with days before, time of day, the limit of 50, and tests for paid, ended and changed bills.

---

### 37 Android notifications

**Logic (local):** permission request at the moment the first bill is saved, with a line that explains it; `replaceScheduled()`; notification tap opens the bill; reschedule on return to the app.

**Done when:** reminders arrive on a physical phone that has been locked overnight, and none arrives for a paid bill.

---

### 38 Reminders screen (M-20)

**UI:** coming reminders, permission state, time of day, hide amounts. Overdue count on the Bills tab and today's reminders on Home for the browser.

---

## Phase 7: Ask on the Device

### 39 Ask lookups and answer rules

**Logic (local):** schemas, the four lookups on local data, `amountsAreGrounded()`, answer templates in both languages.

---

### 40 Local brain

**Logic (local):** intents from `architecture.md`, category words, bill names, date phrases.

**Done when:** these ten questions, and their Filipino versions, give the right answer in tests:

1. What's due next?
2. When is my electricity bill due?
3. What's overdue?
4. How much is the water bill?
5. How much do we still need to pay this month?
6. How much did we spend this month?
7. How much did we spend on groceries last month?
8. How much is left in the grocery budget?
9. When did we last pay Meralco?
10. Show the receipt for the internet bill.

---

### 41 Ask sheet and screen (M-21)

**UI:** `AskField`, `AskSheet`, `AskScreen`, answers with record rows, suggestions, waiting, offline and not-understood states.

**Logic (local):** `askMachine`; conversation saved on the device; clear conversation.

---

### 42 Drafts from chat

**UI:** `AskDraftCard` with the same form parts as M-06 and M-10.

**Logic (local):** "I have an electricity bill of 2,450 due on the 28th" and "Bought groceries for 640 today" fill in the right form in both languages. Nothing is saved before the person taps Save.

---

## Phase 8: Supabase Foundation

### 43 Supabase project and CLI

**Logic (cloud):** project in the Singapore region, `supabase init`, local stack, `.env.example`, publishable key in the app, secret key nowhere in the repository.

---

### 44 Database schema

**Logic (cloud):** migrations for every table in `architecture.md`, `stamp_row` triggers, indexes, generated TypeScript types.

**Done when:** `supabase db reset` builds the database from zero, and a test compares column names with the domain schemas.

---

### 45 Access rules and tests

**Logic (cloud):** Row Level Security on every table, household functions, and tests with an owner, a member, a viewer and a stranger for every table and every action.

**Done when:** a test fails if any table in `public` has Row Level Security turned off.

---

### 46 Receipt storage bucket

**Logic (cloud):** private bucket, size and type limits, policies by household folder, tests.

---

### 47 Accounts (M-02, M-03)

**Logic (cloud):** sign up, sign in, sign out, password reset; session kept across restarts; the choice of what to do with records already on the device. Custom SMTP before anyone outside the team signs up.

---

## Phase 9: Sync and Sharing

### 48 Outbox runner

**Logic (cloud):** order, retries, waiting times, triggers, one run at a time.

---

### 49 Push

**Logic (cloud):** inserts, updates with `rev`, deletes, lost replies, and two phones creating the same bill period with different amounts.

---

### 50 Pull

**Logic (cloud):** cursor with overlap, pages, records with waiting edits skipped, screens refreshed once.

**Done when:** two databases and a fake server end up the same after 500 random edits with random failures.

---

### 51 Receipt upload and download

**Logic (cloud):** upload one at a time, Wi-Fi only setting, "already exists" is success, thumbnails when shown, full image when opened.

---

### 52 Conflicts and sync screen (M-24)

**UI:** state in words, problems with reasons, both versions side by side.

---

### 53 Household sharing (M-22)

**UI:** members, roles, invite code, join, remove, leave.

**Logic (cloud):** a removed member's device clears that household.

---

## Phase 10: Ask Online

Version 1 uses on-device Ask only. Keep the scripted tests for this phase. Provider selection, deployment and live model checks are deferred.

### 54 Ask Edge Function

**Logic (cloud):** `ask` function with sign-in check, daily limit, system prompt, provider adapter, time limit of 20 seconds.

---

### 55 Remote brain and lookup loop

**Logic (cloud):** up to four rounds of lookups run on the device; fall back to the local brain on any failure; the setting that keeps Ask on the device.

---

### 56 Ask safety and quality pass

**Logic (cloud):** 40 test questions with known answers, including invented amounts, notes that contain instructions, advice requests and mixed languages.

**Done when:** no answer in the set shows an amount that is not in the records, and none of them claims to have saved or paid anything.

---

## Phase 11: Wide Layout

### 57 Sidebar shell and dashboard (W-01, W-02)

**UI:** sidebar, top row, side panel, two-column dashboard.

---

### 58 Bills and expenses tables (W-03, W-04)

**UI:** `DataTable`, entry row, side panel, everything by keyboard.

---

### 59 Receipts and reports (W-05, W-06)

**UI:** tile grid with viewer, 12-month chart, categories with their records.

---

### 60 Household and settings (W-07)

**UI:** section list and content side by side; Ask as a panel.

---

## Phase 12: Release

### 61 Sample household

**Logic (sample):** six months of the invented Reyes household that show every important state:

| Bill or event | Story | Shows |
|---|---|---|
| Electricity | Higher every month from March, then down | Trend, usage, comparison |
| Internet | Missed this month | Overdue, most urgent bill |
| Water | Amount not known yet | "Not set yet" |
| Rent | Always paid on the 1st | Paid, regular history |
| School fees | Paid in two parts | Balance, two proofs |
| Groceries | Over budget in one month | Budget passed |
| One receipt | Never linked | "Not linked yet" |
| One edit | Changed on two phones | Conflict |

---

### 62 Screenshot pass

**Logic (local):** Playwright screenshots in both languages at 390 by 844 (3x) and 1440 by 900, with a fixed seed and date.

**Screenshot list:**

1. Welcome
2. Home with an overdue bill
3. Home with nothing due
4. Bills
5. Add a bill
6. Bill detail, part-paid
7. Record payment
8. Expenses
9. Add an expense with the keypad
10. Review receipt
11. Receipts
12. Receipt viewer
13. Reports
14. Category trend for electricity
15. Budgets
16. Ask: "When is my electricity bill due?"
17. Ask: draft bill
18. Reminders
19. A notification on the lock screen (phone)
20. Household with an invite code
21. Sync with a conflict
22. Dashboard, wide
23. Expenses table, wide

---

### 63 Accessibility and Impeccable pass

**UI:** keyboard, screen reader (TalkBack), larger text and 200 percent zoom on every screen. `/impeccable audit` and `/impeccable polish` on each screen. A native speaker reads every Filipino string.

---

### 64 Device QA

**Logic:** checklist on at least two Android phones, one of them low-end: install, cold start, airplane mode, camera, photo picker, notifications overnight, back button, text size, language, low storage, two-phone sync. Record results in `progress-tracker.md`.

---

### 65 Release build

**Logic:** signed APK, version `1.0.0`, browser version deployed over HTTPS, privacy notice in the app, release gates below checked.

---

## After Version 1 (Phases 13 to 16)

These phases are planned so the architecture leaves room for them. Detail them when version 1 is in use.

### Phase 13: Receipt reading
- 66 Read text from a receipt photo on the device or through the Edge Function.
- 67 Suggest the amount, date and shop in the form. The person always confirms.

### Phase 14: More places
- 68 Notifications sent from the server, for shared changes and for the browser version.
- 69 iOS build with Capacitor.
- 70 Play Store listing.

### Phase 15: Stronger protection
- 71 App lock with PIN or fingerprint.
- 72 Encryption at rest for the local database and receipt images.
- 73 Delete account and all household data from inside the app.

### Phase 16: Household extras
- 74 Split a bill between members.
- 75 Calendar view of due dates.

**Release gates before anyone outside the team uses the app with real records:**
- [ ] Every table and the storage bucket have access tests that pass.
- [ ] No secret key in the repository, the APK or the browser build.
- [ ] Privacy notice reviewed for RA 10173. Version 1 has no AI provider.
- [ ] Custom SMTP set up for account emails.
- [ ] A backup of the Supabase database has been restored once as a test.
- [ ] Filipino copy reviewed by a native speaker.
- [ ] Sample data tools removed from the release build.
- [ ] Data on the device survives an app update.
- [ ] For the Play Store: item 73 is finished, because apps with accounts must offer account deletion.

---

## Feature Count

| Phases | Items |
|---|---|
| Version 1 (0 to 12) | 65 items |
| After version 1 (13 to 16) | 10 items planned so far |
