# Progress Tracker

Update this file after every completed build-plan item. Any AI agent or team member reading it should immediately know what is done, what is in progress, what is next, which decisions were made, and which questions are still open.

---

## Current Status

**Phase:** 12 (Release). Phase 10 waits for the choice of an AI provider, and Phase 8 and 9 for a real Supabase project
**Last completed:** Item 62 Screenshot pass (2026-12-26). Phase 6 still needs one night on a real phone: see item 37
**In progress:** Item 43 Supabase project and CLI: the part in the repository is done (feat/43-supabase-setup). Item 44 still needs the generated types
**Next:** The parts that need a person: a native speaker of Filipino (63), two real phones (64), the signing key, hosting and the release gates (65)
**Blocked:** The online project of item 43 needs the owner of a Supabase account. The steps are in `supabase/README.md`
**Build target:** Version 1 (Phases 0 to 12)

---

## How to Update

After finishing an item:

1. Tick the item below and add the date and the pull request or commit reference: `- [x] 05 Tokens, fonts and base styles (2027-01-14, #12)`.
2. Update Current Status.
3. Add any decision to Decisions Made During Build, with date, reason, and the context files you changed.
4. Add workarounds, surprises and deviations to Notes.
5. Add new Filipino strings that need native review to the review list.
6. If the item touched device features, add a row to the Device QA Log.

---

## Pinned Versions

Fill this in as items install packages. The planning references are in `library-docs.md`; they are the newest versions on npm on 25 December 2026, not installed versions.

| Package | Pinned | Notes |
|---|---|---|
| node | 24.11.1 | 24 or newer |
| bun | 1.4.5 | Item 01 |
| turbo, @biomejs/biome, typescript, vitest | 2.11.17, 2.6.12, 7.1.2, 5.1.2 | Items 01 and 02 |
| react, react-dom, vite, tailwindcss, vite-plugin-pwa | 19.3.1, 19.3.1, 8.4.6, 4.3.5, 2.0.0 | Item 03 |
| @tanstack/react-router, @tanstack/react-query | 1.172.1, 5.108.9 | Item 03 |
| @capacitor/* | core, cli, android 9.2.1; camera 9.0.2; filesystem 9.0.0; local-notifications 9.0.1; network, app 9.0.3 | Item 04. The other plugins come with the items that use them |
| Fontsource packages | inter 5.3.2, space-grotesk 5.3.1, space-mono 5.3.1 | Item 05, with clsx 2.1.1 and tailwind-merge 3.7.3 |
| zod, ulid | 4.6.7, 3.0.2 | Item 06 |
| i18next, react-i18next, zustand | 27.2.16, 18.0.4, 5.1.1 | Item 07, with @capacitor/preferences 9.0.3 |
| radix-ui, vaul, sonner, class-variance-authority, lucide-react | 1.9.1, 1.1.2, 2.0.8, 0.7.1, 1.96.0 | Item 08 |
| @testing-library/react, @testing-library/user-event, jsdom | 16.3.3, 14.6.15, 31.3.0 | Item 08 |
| motion | 15.0.3 | Item 09 |
| react-hook-form, @hookform/resolvers | _pending_ | Item 17 |
| dexie, fake-indexeddb | 4.4.7, 6.2.9 | Item 22 |
| @playwright/test | 1.66.1 | Item 26 |
| xstate, @xstate/react | _pending_ | Item 28 |
| recharts | 3.11.3 | Item 18, for the chart of M-07 |
| supabase (CLI) | 3.8.0 | Item 43 |
| @electric-sql/pglite | 0.6.4 | Item 44 |
| @supabase/supabase-js | 2.121.0 | Item 47 |

---

## Progress

### Phase 0: Workspace Foundation

- [x] 01 Monorepo scaffold (2026-12-25, feat/01-monorepo-scaffold)
- [x] 02 Tooling (2026-12-25, feat/02-tooling)
- [x] 03 Web app shell (browser) (2026-12-25, feat/03-web-shell)
- [x] 04 Capacitor Android shell and device check screen (2026-12-25, feat/04-capacitor-android)
- [x] 05 Tokens, fonts and base styles (2026-12-25, feat/05-tokens-fonts-base)
- [x] 06 Domain schemas and sample data (2026-12-25, feat/06-domain-sample-data)
- [x] 07 Internationalisation (2026-12-25, feat/07-i18n)

### Phase 1: Design System

- [x] 08 Primitives (2026-12-25, feat/08-primitives)
- [x] 09 Motion (2026-12-25, feat/09-motion)
- [x] 10 Core components (2026-12-25, feat/10-core-components)
- [x] 11 Brand, icons and empty states (2026-12-25, feat/11-brand)
- [x] 12 Shells and navigation (2026-12-25, feat/12-shells)
- [x] 13 Component gallery (2026-12-25, feat/13-gallery)

### Phase 2: Core Screens

- [x] 14 Welcome, sign-in and household setup (M-01 to M-03) (2026-12-25, feat/14-welcome)
- [x] 15 Home (M-04) (2026-12-25, feat/15-home)
- [x] 16 Bills (M-05) (2026-12-25, feat/16-bills)
- [x] 17 Add or edit bill (M-06) (2026-12-25, feat/17-bill-form)
- [x] 18 Bill detail and record payment (M-07, M-08) (2026-12-25, feat/18-bill-detail)
- [x] 19 Expenses and expense detail (M-09, M-11) (2026-12-25, feat/19-expenses)
- [x] 20 Add or edit expense (M-10) (2026-12-25, feat/20-expense-form)
- [x] 21 Settings and categories (M-23, M-19) (2026-12-25, feat/21-settings)

### Phase 3: Local Data and Bill Engine

- [x] 22 Local database and repositories (2026-12-25, feat/22-local-database)
- [x] 23 Bill cycle engine (2026-12-25, feat/23-bill-cycle)
- [x] 24 Ledger and totals (2026-12-25, feat/24-ledger)
- [x] 25 Screens on local data (2026-12-25, feat/25-local-screens)
- [x] 26 Offline dry run (2026-12-25, feat/26-offline-run)

### Phase 4: Receipts

- [x] 27 Image pipeline and file store (2026-12-25, feat/27-image-pipeline)
- [x] 28 Capture receipt (M-12) (2026-12-25, feat/28-capture-receipt)
- [x] 29 Review receipt (M-13) (2026-12-25, feat/29-review-receipt)
- [x] 30 Receipts (M-14) (2026-12-25, feat/30-receipts)
- [x] 31 Receipt viewer (M-15) (2026-12-25, feat/31-receipt-viewer)

### Phase 5: Reports, Budgets and Export

- [x] 32 Reports (M-16) (2026-12-25, feat/32-reports)
- [x] 33 Category trend (M-17) (2026-12-25, feat/33-category-trend)
- [x] 34 Budgets (M-18) (2026-12-25, feat/34-budgets)
- [x] 35 Export (M-25) (2026-12-25, feat/35-export)

### Phase 6: Reminders

- [x] 36 Reminder planner (2026-12-26, feat/36-reminder-planner)
- [x] 37 Android notifications (2026-12-26, feat/37-android-notifications). Still open: the "Done when" on a physical phone overnight
- [x] 38 Reminders screen (M-20) (2026-12-26, feat/38-reminders-screen)

### Phase 7: Ask on the Device

- [x] 39 Ask lookups and answer rules (2026-12-26, feat/39-ask-lookups)
- [x] 40 Local brain (2026-12-26, feat/40-local-brain)
- [x] 41 Ask sheet and screen (M-21) (2026-12-26, feat/41-ask-screen)
- [x] 42 Drafts from chat (2026-12-26, feat/42-ask-drafts)

### Phase 8: Supabase Foundation

- [ ] 43 Supabase project and CLI
- [x] 44 Database schema (2026-12-26, feat/44-database-schema)
- [x] 45 Access rules and tests (2026-12-26, feat/45-access-rules)
- [x] 46 Receipt storage bucket (2026-12-26, feat/46-receipt-storage)
- [x] 47 Accounts (M-02, M-03) (2026-12-26, feat/47-accounts)

### Phase 9: Sync and Sharing

- [x] 48 Outbox runner (2026-12-26, feat/48-outbox-runner)
- [x] 49 Push (2026-12-26, feat/49-push)
- [x] 50 Pull (2026-12-26, feat/50-pull)
- [x] 51 Receipt upload and download (2026-12-26, feat/51-receipt-sync)
- [x] 52 Conflicts and sync screen (M-24) (2026-12-26, feat/52-sync-screen)
- [x] 53 Household sharing (M-22) (2026-12-26, feat/53-household-sharing)

### Phase 10: Ask Online

- [ ] 54 Ask Edge Function: everything except the AI provider is done (2026-12-26, feat/54-ask-function). `provider.ts` waits for question 5
- [x] 55 Remote brain and lookup loop (2026-12-26, feat/55-remote-brain). Tried with a scripted model, not with a real one
- [ ] 56 Ask safety and quality pass: the 40 questions pass with a model that lies on purpose (2026-12-26, feat/56-ask-safety). The same questions with the real model wait for question 5

### Phase 11: Wide Layout

- [x] 57 Sidebar shell and dashboard (W-01, W-02) (2026-12-26, feat/57-sidebar-shell)
- [x] 58 Bills and expenses tables (W-03, W-04) (2026-12-26, feat/58-tables)
- [x] 59 Receipts and reports (W-05, W-06) (2026-12-26, feat/59-receipts-reports)
- [x] 60 Household and settings (W-07) (2026-12-26, feat/60-settings-ask-panel)

### Phase 12: Release

- [x] 61 Sample household (2026-12-26, feat/61-sample-household)
- [x] 62 Screenshot pass (2026-12-26, feat/62-screenshots)
- [ ] 63 Accessibility and Impeccable pass: everything except the native speaker is done (2026-12-26, feat/63-accessibility)
- [ ] 64 Device QA: done on the emulator (2026-12-26, feat/64-device-qa). Two real phones and one night wait for a person; the list is under the Device QA Log
- [ ] 65 Release build: version 1.0.0, signing, the privacy notice and the release script are done (2026-12-26, feat/65-release-build). The real key, the address of the browser version and the gates below wait for a person

### After Version 1 (Phases 13 to 16)

- [ ] Phase 13: Receipt reading (66 to 67)
- [ ] Phase 14: More places (68 to 70)
- [ ] Phase 15: Stronger protection (71 to 73, release gates)
- [ ] Phase 16: Household extras (74 to 75)

---

## Feature Status

One row per feature from the project brief. Status values: `planned`, `ui`, `local`, `synced`, `done`.

| Feature | Items | Status | Works offline | Notes |
|---|---|---|---|---|
| Record household expenses | 19, 20, 25 | planned | Yes | |
| Track monthly bills with due dates | 16 to 18, 23 | planned | Yes | |
| Categories | 06, 21 | planned | Yes | 16 built in |
| Capture or upload receipt photos | 27 to 31 | planned | Yes | |
| Dashboard | 15, 57 | built | Yes | Home on phones, Dashboard on wide screens |
| Expense summaries and trends | 24, 32, 33 | planned | Yes | |
| Budgets | 34 | planned | Yes | Added to the brief; confirm (question 9) |
| Payment reminders | 36 to 38 | built, not yet tried on a real phone overnight | Yes | Android notifications; inside the app in a browser |
| Android APK | 04, 65 | planned | | |
| Offline-first storage | 22, 26 | planned | Yes | |
| Automatic sync with Supabase | 43 to 52 | built, not yet tried on a real project | Catches up later | Item 43 needs the owner of a Supabase account |
| Several devices and family sharing | 47, 53 | built, not yet tried on a real project | Catches up later | |
| Ask (AI chat) | 39 to 42, 54 to 56 | local | Common questions | |

---

## Decisions Made

Decisions from the project brief. Changing one needs the team's agreement.

- React, Vite and TypeScript for the app; Capacitor for the Android APK.
- Offline first: a local database and local file storage are the first place anything is saved.
- Supabase for the cloud: PostgreSQL for records, Supabase Storage for images. Sync is automatic.
- The CircleCI analysis in `DESIGN.md` is the visual reference.
- An AI chat that answers questions about the household's records.
- English first, Filipino second.

## Decisions Made During Planning

These were made while writing the context files. Each can still change cheaply before the item in the last column.

| Date | Decision | Reason | Files | Cheap to change before |
|---|---|---|---|---|
| 2026-12-25 | "HomeLedger" and `com.homeledger.app` as working names | The brief has no name | All | Item 01 (name), 65 (app ID) |
| 2026-12-25 | One app for browser and Android, with a second layout from 1024 px | One codebase to build and test | architecture.md | Item 12 |
| 2026-12-25 | Monorepo with Bun and Turborepo | Kept from the template these files follow | architecture.md | Item 01 |
| 2026-12-25 | Dexie over IndexedDB as the local database, instead of SQLite | One implementation for the browser and the APK. SQLite would need a native plugin and a second path for the browser. Android may clear web storage when space is low, so the app asks for persistent storage | architecture.md | Item 22 |
| 2026-12-25 | Receipt images as files on Android, not in the database | Large images stay out of web storage | architecture.md | Item 27 |
| 2026-12-25 | The app works without an account | Offline first should include the first launch | project-overview.md | Item 14 |
| 2026-12-25 | A bill and its monthly periods are separate records, and period IDs are derived | Amounts change every month; two offline phones must not create duplicates | architecture.md | Item 06 |
| 2026-12-25 | Four bill statuses, worked out from dates and payments | They cannot go out of date, and they match the four badge colours in `DESIGN.md` | project-overview.md | Item 06 |
| 2026-12-25 | Amounts as whole centavos | Decimals lose centavos | architecture.md | Item 06 |
| 2026-12-25 | When two people edit the same record, keep the server's version and show the other | Overwriting an amount silently is worse than asking | architecture.md | Item 49 |
| 2026-12-25 | The app talks to Supabase directly, protected by Row Level Security | No server of our own to run. Only the AI call needs one, so it is an Edge Function | architecture.md | Item 43 |
| 2026-12-25 | Three roles: owner, member, viewer | Covers a grandparent who should see but not change | project-overview.md | Item 45 |
| 2026-12-25 | Ask answers common questions on the device first and uses the AI model for the rest | Works offline, costs nothing for common questions, and sends less data away | architecture.md | Item 39 |
| 2026-12-25 | Ask drafts bills and expenses but never saves them | A misheard amount must not enter the records | architecture.md | Item 42 |
| 2026-12-25 | Reminders are scheduled on the device, without exact alarms | No server needed and no special permission | architecture.md | Item 37 |
| 2026-12-25 | Status badges at 12 px with a thin border, and a 40 px figure size for phones | `DESIGN.md` describes a desktop site. Its 10 px badge and 57 px figure do not work at 360 px | ui-tokens.md | Item 05 |
| 2026-12-25 | No pie charts, no colour per category | Sixteen colours cannot be told apart | ui-rules.md | Item 32 |

## Decisions Made During Build

| Date | Decision | Reason | Files |
|---|---|---|---|
| 2026-12-25 | Bun uses the `hoisted` layout and exact versions (`bunfig.toml`) | New Bun workspaces default to `isolated`. The Android project that Capacitor generates points into `node_modules` | bunfig.toml |
| 2026-12-25 | Biome skips Markdown, `.claude/` and `.impeccable/` | Its formatter rewrites the context files and `DESIGN.md`, which must not be edited | biome.json |
| 2026-12-25 | `.claude/` is not committed; `.impeccable/config.json` is | The skill and its hook are installed per machine with `npx impeccable install`. The font exceptions are shared | .gitignore |
| 2026-12-25 | Our manifest removes `SCHEDULE_EXACT_ALARM`, and every notification sets `isExactNotification: false` | The notifications plugin now adds that permission itself, and its default opens Android's alarm settings when the permission is missing | library-docs.md, architecture.md |
| 2026-12-25 | The browser file store receives its storage from the app | `device` may not import `data`, where the database will be. Until item 22 the browser keeps files in memory only | None |
| 2026-12-25 | The app is named ListBud, with the app ID `com.listbud.app` and packages under `@listbud/` | The user chose the name. The folder on the developer machine keeps its old name | All |
| 2026-12-25 | Photos are taken with the deprecated `getPhoto`; choosing one still uses `chooseFromGallery` | `takePhoto` in camera 9.0.2 loses the photo when Android closes the app behind the camera. Seen on the test phone, and open upstream (ionic-team/capacitor-camera issue 53) | library-docs.md, architecture.md |
| 2026-12-25 | Space Mono also loads its `latin-ext` file | Without it, its ₱ came from a system font | ui-tokens.md |
| 2026-12-25 | The built-in category IDs are listed in `@listbud/domain`; their names, icons and defaults stay in `@listbud/ledger` | The domain schema has to check a `categoryId` before every save, and `domain` may not import `ledger` | code-standards.md |
| 2026-12-25 | Sample dates are counted from today, and the seed is `{ seed, today }` | With fixed dates every sample bill would be overdue within a few weeks. Screenshots pass a fixed today | None |
| 2026-12-25 | Logs keep only an error's name and codes, never its message | A message can repeat what a person typed | None |
| 2026-12-25 | `AppError.messageKey` is an `ErrorKey`, not any text | A missing error text is found by the compiler, not by a person | code-standards.md, library-docs.md |
| 2026-12-25 | Selected checkboxes and switches are navy, not mint | One mint pill per screen; a selected chip is already navy | ui-tokens.md |
| 2026-12-25 | Sheets are `content` or `full` height, instead of half and full | A sheet with three rows needs less than half the screen, and one with larger text needs more | ui-registry.md |
| 2026-12-25 | A danger dialog opens with no button focused and ignores taps outside | A stray Enter or tap must not delete a household | ui-registry.md |
| 2026-12-25 | New token `animate-spin` for the loader, and one icon line weight (1.75) in base.css | The button loader needs it; ui-rules.md sets the weight | ui-tokens.md |
| 2026-12-25 | New tokens `animate-fade-in` and `animate-fade-out` for dialogs | A dialog has no direction to come from, so it fades | ui-tokens.md |
| 2026-12-25 | `DateField` accepts a date only once it is complete, and goes back to the last one otherwise | A keyboard gives half-typed dates such as the year 0002 | None |
| 2026-12-25 | `formatPesosShort()`, `splitPesos()` and date styles were added to `domain` | Only `domain` may know that a peso has 100 centavos | None |
| 2026-12-25 | The temporary app icon is the letters "lb" in Space Grotesk 700, white on navy | An app needs an icon now, and no symbol may be invented | assets/brand/README.md |
| 2026-12-25 | The Android splash is a plain canvas colour with the app icon | The template showed Capacitor's own logo | None |
| 2026-12-25 | Tabs replace each other in the history | Android back leaves the app from a tab and does not walk through every tab visited | layout/TabBar.tsx |
| 2026-12-25 | Back from Home puts the app in the background (`minimizeApp`) and does not end it | This is what Android itself does, and it reopens at once | packages/device/src/system |
| 2026-12-25 | `@listbud/device` has a `system` adapter: back button, keyboard, status bar style | Every native capability goes through the device package | packages/device |
| 2026-12-25 | A date in words, such as "Sa loob ng 3 araw", may wrap; a written date may not | In Filipino with larger text the words ran under the status badge | components/date-text |
| 2026-12-25 | In sample mode, signing in opens the Reyes household and "Start on this device" opens a new, empty one | Both the full and the empty screens can be seen | apps/web/src/lib/account.ts |
| 2026-12-25 | A 16th i18n namespace, `welcome` | M-01 to M-03 are seen before there is anything else | packages/i18n |
| 2026-12-25 | A field is checked after typing in it, not when it is only passed through | The error of an empty field moved the button away during the click, and the click was lost | lib/useAppForm.ts, primitives/button.tsx |
| 2026-12-25 | New passwords need at least 8 characters | A common minimum. Set the same in Supabase in item 47 | packages/domain/src/account |
| 2026-12-25 | Back from Home or Welcome always leaves the app | The set-up screens are not a way back | lib/useAndroidBack.ts |
| 2026-12-25 | Home shows the skeleton until the household member is known | Otherwise Record payment appears a moment after the rest | screens/home |
| 2026-12-25 | Chart labels leave out the peso sign: 18.4k | Six labels do not fit at 360 px with larger text. ui-rules.md already writes it this way | packages/domain/src/money.ts |
| 2026-12-25 | Everyday phone checks run on an Android emulator | The owner asked not to use their own phone | Device QA Log |
| 2026-12-25 | Bills lists earlier months with an unpaid bill first, then this month and later, then finished months, latest first | Keeps overdue bills on top when the list is grouped by month | packages/ledger/src/billList.ts |
| 2026-12-25 | "Still to pay" adds bills due up to the end of this month, overdue ones of earlier months too, and says how many have no amount yet | A total that leaves a bill out must say so | packages/ledger/src/billList.ts |
| 2026-12-25 | The filters of a tab are in the address, and in the session store while another tab is open | ui-rules.md: each tab remembers its filters | stores/session.ts, layout/TabBar.tsx |
| 2026-12-25 | With "The amount changes every time" on, a new bill can still take the amount of its first bill | The paper bill is often in the person's hand when they add it | screens/bills/billForm.ts |
| 2026-12-25 | The first due date starts empty, and the form says how many overdue bills a past date would add | A wrong default or a typing mistake would create bills nobody owes | screens/bills/BillFields.tsx |
| 2026-12-25 | The company is found in the bill's name, there is no second field for it | One field less to fill in | screens/bills/billForm.ts |
| 2026-12-25 | The ID of a new bill is made when the form opens | Trying again after a failed save must not add the bill twice | screens/bills/BillFormScreen.tsx |
| 2026-12-25 | `recharts` came with item 18, not item 33 | M-07 needs TrendChart. It is on the approved list, and loads only with the first chart | packages/ui/src/components/charts |
| 2026-12-25 | A bill opens at one due date, `?due=2026-12-28`. Without it: the oldest unpaid one, or the latest | A tap on an older bill has to show that month and its payments | screens/bills/billSearch.ts |
| 2026-12-25 | "End this bill" keeps the due date on the screen as the last one. It can be started again from the same menu | The bill that is already there still has to be paid | screens/bills/BillMenu.tsx |
| 2026-12-25 | A payment may be more than what is left. The form says by how much and still saves | People do pay a little extra. The line catches one zero too many | screens/bills/PayBillScreen.tsx |
| 2026-12-25 | Undo of a payment that had set the amount also clears the amount | The amount was only known because of that payment | lib/billQueries.ts |
| 2026-12-25 | Expenses opens with all dates, and has a chip "All dates" that M-09 does not list | A search has to find old expenses too, and a chosen period needs a way back | screens/expenses/ExpenseFilters.tsx |
| 2026-12-25 | The address of Expenses keeps `period=this-month` by name, and `from` and `to` only for chosen dates | A kept filter must still be right after the month changes. The example in code-standards.md used `month` | screens/expenses/expenseFilter.ts |
| 2026-12-25 | In sample mode the receipt pictures come from the sample data, and are never written to the device | The Android file store saves `.jpg` files, and the samples are SVG | lib/sampleImages.ts |
| 2026-12-25 | After a new expense the toast offers "Add another", after an edit it offers Undo | `architecture.md` said Undo and `ui-rules.md` said "Add another"; ui-rules decides about screens | architecture.md, lib/expenseQueries.ts |
| 2026-12-25 | A new expense never asks before leaving. It is kept as a draft for the same day, and the form then offers "Start over" | Quick Entry Rules. An edit still asks, because the old record is there | screens/expenses/ExpenseFormScreen.tsx |
| 2026-12-25 | With the keyboard open, the space under the title bar and around the Save button is smaller on every form | Amount, category and Save must fit at 360 x 640 px | layout/StackShell.tsx, layout/ActionBand.tsx |
| 2026-12-25 | Larger text and Reduce motion are on Welcome too, under the language | `project-overview.md` (Reading comfort) asks for it; `ui-rules.md` M-01 did not list them | screens/settings/ReadingSettings.tsx, ui-rules.md |
| 2026-12-25 | The last visible category of a kind cannot be hidden | A form without any category could not be saved | screens/settings/CategoriesScreen.tsx |
| 2026-12-25 | Settings lists only the rows whose screens exist. The others come with their items | A row that opens an unfinished screen helps nobody | screens/settings/SettingsScreen.tsx |
| 2026-12-25 | The database also has tables for households, members, custom categories, category preferences, budgets and conversations, and indexes only what is queried | The first draft in `architecture.md` left these records out | packages/data/src/db.ts, architecture.md |
| 2026-12-25 | Which household is open is kept in the `syncState` table, in the same transaction that creates it | In Preferences the two could disagree after a crash | packages/data/src/local/currentHousehold.ts |
| 2026-12-25 | A new household makes no outbox entry | `create_household` tells the server about it at the first sign-in | packages/data/src/households/repository.ts |
| 2026-12-25 | `bills.save()` takes today's date and saves the bill with its periods in one transaction | A bill without its periods would be invisible in every list | packages/data/src/repositories.ts |
| 2026-12-25 | An amount that somebody typed for a coming bill survives every edit of the bill | "Never lose what someone typed" is stronger than "removed and created again" | packages/ledger/src/billPeriods.ts |
| 2026-12-25 | After a change, a screen that is still loading for the first time is loaded again | TanStack Query would keep the old answer. New bills stayed invisible after the app started | apps/web/src/lib/useChange.ts |
| 2026-12-25 | "Smaller categories" needs at least two small categories | One category alone under another name would only be hidden | packages/ledger/src/categoryTotals.ts |
| 2026-12-25 | A build uses the real records unless `VITE_DATA_MODE=sample` is set. Development still starts with sample data | An APK with invented records by accident would be worse than a developer setting one variable | apps/web/src/lib/appEnv.ts |
| 2026-12-25 | With real records, signing in, joining and resetting a password say "Accounts are not ready yet" until item 47 | The stand-in accepted any password, and nobody may believe that their records are on a server | apps/web/src/lib/account.ts |
| 2026-12-25 | A new bill is a draft too, on the device and for the same day. Leaving the form on purpose forgets it; closing the app does not | Never lose what someone typed. The bill form still asks before leaving | apps/web/src/lib/useFormDraft.ts |
| 2026-12-25 | A draft holds the ID of the record it becomes. "Start over" makes a new ID | Saving again after a crash must not add a record twice, and must not replace another one | apps/web/src/lib/useFormDraft.ts |
| 2026-12-25 | The clean-up deletes only files whose saving was announced and never finished, one hour later or more | Deleting every file without a record would delete all photos of a family after Android cleared the database (open question 15) | packages/data/src/receipts/announced.ts |
| 2026-12-25 | A thumbnail has its shortest side at 320 px, not its longest | A long receipt would be about 100 px wide, and its shop name unreadable | packages/receipts/src/fitImage.ts |
| 2026-12-25 | Photos that were taken and never saved are deleted a day later | They hold the GPS position, and Android never empties the camera's folder. A day leaves time for a photo that came back after a restart | packages/device/src/camera/discardCopy.ts |
| 2026-12-25 | The capture machine takes its work from outside through `createCaptureMachine()`, and the draft's ID becomes the receipt's ID | The machine can be tested without a camera, and a second try after a failed save cannot add the receipt twice | packages/receipts/src/receiptCaptureMachine.ts |
| 2026-12-25 | Retake keeps the first photo until another one is there | Somebody who closes the camera would otherwise lose the photo they had | packages/receipts/src/receiptCaptureMachine.ts |
| 2026-12-25 | "New expense" saves the photo first, as not linked, and the expense takes it when it is saved | Somebody who leaves the expense form still has the photo | apps/web/src/screens/capture/ReviewScreen.tsx |
| 2026-12-25 | A photo counts as small below 500 px across and as dark below 50 of 255. It is only a hint | The rules ask for the hint and give no numbers. These are first guesses, to be checked with real receipts | packages/receipts/src/photoProblem.ts |
| 2026-12-25 | The code is on GitHub, and commits use GitHub's no-reply address | The repository is public, so a private address in the commits would be public too | `git config user.email` in this folder |
| 2026-12-25 | A receipt whose record is gone counts as "Not linked yet", in the filter and on its tile | Otherwise no filter but "All" would show the photo, and it could not be linked again | packages/ledger/src/receiptList.ts |
| 2026-12-25 | The search of receipts also finds the company of a bill, and reads an amount from its first digit | People look for "Meralco" and not for "Electricity". With "284" in the middle of an amount, short numbers would match nearly everything | packages/ledger/src/receiptList.ts |
| 2026-12-25 | The tiles are on the canvas, not in a white card | The photos are white already, and a card around them would be a card in a card | packages/ui/src/components/receipt-tile/ |
| 2026-12-25 | Deleting a receipt leaves its photo on the device, and `receipts.restore()` brings the record back | Undo has to bring back the photo too. The photos of deleted receipts are not cleaned up yet | packages/data/src/repositories.ts |
| 2026-12-25 | A shared photo is copied to `shared/` in the cache first, and the copy is deleted at the next share | Android may share only from the cache, and the other app can still be reading the copy when the share sheet closes | packages/device/src/share/adapters.ts |
| 2026-12-25 | The name of a shared receipt has only its day: `receipt-2026-12-25.jpg` | The person who gets the file does not have to know the name of the bill or the shop | apps/web/src/lib/useShareReceipt.ts |
| 2026-12-25 | The capture opens as a layer on top of a form (`CaptureLayer`), and not as a route | A route would close the form, and what was typed would be lost | apps/web/src/screens/capture/CaptureLayer.tsx |
| 2026-12-25 | A photo in a form is saved at once, as not linked. The record takes it when the form is saved | Closing the form, or Android closing the app, loses no photo. It waits under "Not linked yet" | apps/web/src/lib/useFormPhotos.ts |
| 2026-12-25 | Taking a photo off a form only unlinks it. Deleting is only in the viewer | A tap on the X must not lose a photo | apps/web/src/lib/useFormPhotos.ts |
| 2026-12-25 | The bill form has a photo only for a new bill, and it goes to the first due date | A photo belongs to one due date. A bill that is there already has "Receipts" on its own screen | apps/web/src/screens/bills/BillFormScreen.tsx |
| 2026-12-25 | "Receipts" of a bill also shows the proofs of its payments, after the paper bill | People look for both on the bill. The limit of five counts only the photos of the bill itself | apps/web/src/screens/bills/BillReceipts.tsx |
| 2026-12-25 | A month that is over is compared with the whole month before it | The rules only cover the month in progress. All its days are over, so all days of both months count | packages/ledger/src/monthReport.ts |
| 2026-12-25 | The chart keeps the latest six months while one of them is chosen, and its blue column is the chosen month | The columns would move away under the finger that tapped them | packages/ledger/src/monthReport.ts |
| 2026-12-25 | A category bar fills its track by its share of the month | `ui-tokens.md` puts the bar on a track, and a full track beside "33%" would say the wrong thing. This corrects item 32, where the largest bar was always full | packages/ui/src/components/charts/CategoryBars.tsx |
| 2026-12-25 | Choosing a month works like a filter: back leaves Reports, and the month stays while another tab is open | The other tabs do the same with their filters | apps/web/src/screens/reports/ReportsScreen.tsx |
| 2026-12-25 | A ledger entry has the ID of its payment or expense | The list under a total is made from the same entries as the total, so the two cannot disagree | packages/ledger/src/ledgerEntries.ts |
| 2026-12-25 | The trend of a category ends at the chosen month | The last point is the large amount at the top. The chart of Reports is different, because there a column is tapped | packages/ledger/src/categoryReport.ts |
| 2026-12-25 | Usage counts in the month the bill is due, and spending in the month it was paid | A bill of December that is not paid yet has a usage, but nothing was spent. The title says "on the December bill" | packages/ledger/src/categoryReport.ts |
| 2026-12-25 | The trend chart has no second, dashed line yet | The rules name a style for it, but no screen says what it compares with. A year before is a possible use | packages/ui/src/components/charts/TrendChart.tsx |
| 2026-12-25 | Changing a limit counts from the chosen month on. The months before keep the limit they had | A family that raises a budget in December did not have it in November. `budgetChange()` saves a new row, or changes the row that starts in that month | packages/ledger/src/budgetUse.ts |
| 2026-12-25 | Removing a budget removes it from every month, and says so | With only the latest row gone, the limit before it would come back | apps/web/src/lib/budgetQueries.ts |
| 2026-12-25 | A budget for "Other" also counts the spending of deleted categories | The reports show that spending under "Other", and both must say the same | packages/ledger/src/budgetUse.ts |
| 2026-12-25 | Budgets are built although question 9 is open | It is the next item of the plan. The feature is on a branch of its own, so it can be left out | feat/34-budgets |
| 2026-12-25 | The root route loads the categories before the first screen | They came a moment after the records, and until then every category was called "Other" | apps/web/src/routes/__root.tsx |
| 2026-12-25 | "Restore a backup" works only in a household without bills, payments, expenses, receipts, budgets or own categories, and that nobody signed in to | A restore can then never replace something that a family typed. It is checked again in the same transaction that writes | packages/data/src/backups/repository.ts |
| 2026-12-25 | A restored household and its records keep their IDs, and count as never sent to a server | Photos that are still on the phone find their receipts again. Receipts without a photo on this phone are left out | packages/data/src/backups/restoredBackup.ts, apps/web/src/lib/useRestore.ts |
| 2026-12-25 | On Export the kind of file comes before the dates | `ui-rules.md` has the dates first, but a backup has no dates, so they would disappear above the finger | apps/web/src/screens/export/ExportScreen.tsx |
| 2026-12-25 | Choosing a file goes through `documents` of `@listbud/device`, with one adapter for all devices | A file input works in a browser and in the Android WebView, so no new plugin is needed | packages/device/src/documents/adapters.ts |
| 2026-12-26 | A reminder comes at nine in the morning in Manila, also on a phone that is set to another time zone | The due date is a day in the Philippines. `momentInManila()` in `domain` is the only place that turns a day and a time into a moment | packages/domain/src/dates.ts, packages/ledger/src/planReminders.ts |
| 2026-12-26 | `planReminders()` takes the result of `billSummaries()` | Bill lists already leave out paid, ended and deleted bills there, so a reminder cannot follow another rule than the list | packages/ledger/src/planReminders.ts |
| 2026-12-26 | The question about reminders comes from the root layout, when there is a first reminder to give and Android has not decided yet | It is also right after a restored backup or a joined household, not only after the form of a bill. "Not now" counts as an answer, and ListBud does not ask by itself again | apps/web/src/layout/ReminderRequest.tsx |
| 2026-12-26 | Reminders have their own query key, and `useRefresh()` always reads it again at once | A payment leaves the other queries for the next screen, but the phone must forget the reminder at once | apps/web/src/lib/useChange.ts |
| 2026-12-26 | The number of a reminder is never used again | The plugin takes a notification off the screen when a new one gets its number, so opening the app would have hidden the reminders of that morning | packages/data/src/device |
| 2026-12-26 | A reminder on the screen of the phone goes away when its bill is paid, and stays otherwise | It is about something that is still to do | packages/device/src/notifications |
| 2026-12-26 | "Open settings" is a Capacitor plugin of our own, a few lines of Java | No approved package opens Android's page for the notifications of an app | apps/web/android, architecture.md |
| 2026-12-26 | The time, the days before for a new bill and hidden amounts are kept on this phone, not in the household | Each person has their own phone and their own mornings | apps/web/src/stores/preferences.ts |
| 2026-12-26 | "Reminders for today" is on Home only where no notifications come: in a browser, or on a phone that does not allow them. It leaves out the bill that is in the navy card | Otherwise Home says the same thing twice | apps/web/src/screens/reminders/TodaysReminders.tsx |
| 2026-12-26 | The records of an answer use the entity names of the domain (`billPeriods`, not `bill-period`) | A saved conversation is checked with those names. The sketch in architecture.md had others | architecture.md, packages/agent/src/schemas.ts |
| 2026-12-26 | Templates pass the same check as the model: `acceptAnswer()` | "There is no way around them", also not for our own mistakes | packages/agent/src/guardrails |
| 2026-12-26 | A total shows its records only when there are 5 or fewer | A part of a list looks like all of it | packages/agent/src/lookups |
| 2026-12-26 | The local brain does not answer when the question has one word that it does not know | "How much did we spend on milk tea?" must not get the total of all spending | packages/agent/src/brain |
| 2026-12-26 | Two more intents: `due-between` and `last-bought` | Their example questions are in architecture.md under Lookups, and neither was in the list of intents | architecture.md |
| 2026-12-26 | The Ask field on Home and the Ask button open the sheet. `/ask` is the same conversation at full size, one tap away | `architecture.md` and `ui-registry.md` give both of them the sheet. The records of an answer close it | apps/web/src/screens/ask |
| 2026-12-26 | Suggestions are tried on the records before they are offered | "Only questions Ask can answer" is then also true for a bill with an unusual name | packages/agent/src/brain/workingQuestions.ts |
| 2026-12-26 | Clearing the conversation has Undo instead of a question. A question without an answer is not saved, and the last 100 turns are kept | Undo is what the rest of the app does. The conversation is a help, not a record | packages/agent/src/conversation/askMachine.ts |
| 2026-12-26 | A draft may have no name and no category | "I have a bill of 500 due tomorrow" is worth a form. The form does not save without them | architecture.md, packages/agent/src/schemas.ts |
| 2026-12-26 | `remotePath` is gone from receipts, and `uploadStatus` stays on the device | The path follows from the household, the year and the ID. A phone that wrote it after an upload changed the record by itself, and that could look like a conflict between two people | 0010_receipt_thumbnails.sql, photos.ts |
| 2026-12-26 | The small photo is sent too | Otherwise the grid of another phone would load every large photo | 0010_receipt_thumbnails.sql |
| 2026-12-26 | Pull reads on after the last row, not at a row number as the first sample did | A record that is edited between two pages would make the pull miss another one for good | pull.ts, library-docs.md |
| 2026-12-26 | A new account and a new password use a 6-digit code from an email, not a link | A link opens the browser, and the APK has no address of its own. The person stays in the app | context/architecture.md, supabase/templates |
| 2026-12-26 | Records that are added to another household do not bring budgets and changed categories | That household has its own, and only its owner sets budgets | movedRecords.ts |
| 2026-12-26 | Signing out keeps the records on the device | Nothing that was typed may be lost. A new account on the same phone cannot open them, and is told why | connection.ts |
| 2026-12-26 | `supabase/tests/fakeProject.ts` puts the real SQL behind the requests of supabase-js, for tests and for `bun run fake:cloud` | Docker is not on every computer, and a hand-written copy of the rules would prove nothing | supabase/README.md |
| 2026-12-26 | A used invite code never works again, removing somebody cancels the open codes, and `create_household` does not make a creator who left the owner again | The first version of these functions let a removed person back in | 0007_household_functions.sql |
| 2026-12-26 | The database lets only an owner write budgets | The same as the Budgets screen and project-overview.md | 0005_categories_and_budgets.sql |
| 2026-12-26 | `supabase/` is a workspace, and its tests build the database from the migrations in PGlite | Docker is not on every computer, and these tests run with `bun run test` in 2 seconds | supabase/tests, check-deps.ts |
| 2026-12-26 | `bun run check:secrets` looks for keys in every file that Git knows or would add, and the app refuses to start with a key that is not `sb_publishable_` | The repository is public, and one pasted secret key would open every household | infra/scripts/check-secrets.ts, AGENTS.md |
| 2026-12-26 | Ask makes no draft of a payment. "I paid the electricity bill" gets the questions that work instead | A payment belongs on its bill, and M-08 has checks that a chat form does not have | packages/agent/src/brain/drafts |
| 2026-12-26 | A form that edits a bill or an expense tells `save` which version it started from (`basedOn`, its `updatedAt`). When sync brought a newer one meanwhile, both are kept | Saving replaced the newer version without a word. Undo and menu actions work on what is stored and do not need it | architecture.md |
| 2026-12-26 | A conflict is told with a notice on any screen, and Settings has a "Sync" row that says what to compare or what waits. "Keep this one" and "Use mine" are both slate | Nobody looks for a conflict on a screen they never open. Mint would recommend one of the two versions | ui-registry.md |
| 2026-12-26 | A phone clears a household only when the server answers that this account, which was in it, is not any more. The person reads it first, and the message counts what was never sent | A lost connection, a session that ended or another account on the same phone must not clear anything | architecture.md |
| 2026-12-26 | Leaving first sends what waits, and does not happen without a connection | What somebody typed belongs to the household, also after they are gone | architecture.md |
| 2026-12-26 | An invite code goes from the screen when the members change, and "Copied" stands on the button, not in a toast | The code is used up or cancelled then. The toast lay over Share on a phone | ui-registry.md |
| 2026-12-26 | `openModel()` in `provider.ts` returns null until a provider is chosen. The function then answers "not-ready", before it counts, and Ask keeps to what the device can answer | Everything else can be built and tested without a key | architecture.md, library-docs.md |
| 2026-12-26 | The schemas of Ask are in the function a second time, and a test compares them with `@listbud/agent`. The tests of `supabase` may import `agent` for that | Deno cannot resolve the packages of the workspace | architecture.md, check-deps.ts |
| 2026-12-26 | Ask sends a question only when somebody is signed in, "Ask on this device only" is off, and the fixed rules have no answer. A line under the question says so. Without an account it says that it answers common questions, not that it needs a connection | The person knows before typing that a question may leave the phone. A connection would not help without an account | AskProvider.tsx, AccountSettings.tsx |
| 2026-12-26 | A form from the model always comes with our own words, never with those of the model | "I saved it" next to a form would be false | draftAnswer.ts |
| 2026-12-26 | When the model fails after a lookup, that lookup is shown in fixed words. When it fails before one, Ask says why and offers questions that work | The records are right even when the sentence was not | answerRemotely.ts |
| 2026-12-26 | New error code `limit-reached` | "Try again later" is wrong advice when the day is used up | result.ts |
| 2026-12-26 | What the model writes passes `isSafeModelText()` before `acceptAnswer()`: amounts without a sign or in words, dates, claims to have saved or paid something, and advice. When in doubt the records are shown in fixed words | The prompt asks for all this, but only code can promise it. A sentence that is stopped without need costs little | modelText.ts, architecture.md |
| 2026-12-26 | A name from the records does not vouch for an amount any more. In the text of a model it is left out of the checks only in quotes | A shop called "Rent is ₱5,000" would have made that sentence pass | amountCheck.ts, prompt.ts |
| 2026-12-26 | `SidebarShell` is in `RootLayout`, not in `_tabs.tsx`, and draws the list of a tab itself | The routes of records and forms are beside `_tabs.tsx`, not inside it. Only the root can show a list and a record together. The open route keeps one place in the page, so turning a tablet keeps a half-filled form | architecture.md | Item 57 |
| 2026-12-26 | In the wide layout forms open in the side panel, and pages from Settings in the content | A form is about a record of the list beside it. The panel has the width of a phone, so the forms need no second design | architecture.md, ui-registry.md | Item 57 |
| 2026-12-26 | Add is slate while a panel or a page is open | There is one mint button on a screen, and then it is the one of the record or the form | ui-registry.md | Item 57 |
| 2026-12-26 | The dashboard has two columns from about 1230 px, and one below. A panel takes the whole content when the list has no room beside it | With larger text at 1024 px, names broke into single letters. The limits follow the text size | ui-registry.md | Item 57 |
| 2026-12-26 | New breakpoint `xl`, 1280 px | The 64 px gutters need more room than 1024 px has | ui-tokens.md | Item 57 |
| 2026-12-26 | A list is a table from 36 rem of room, measured on the list and not on the window | With the side panel open, or with larger text, a wide window can have little room. Below it the rows of a phone stay | ui-registry.md | Item 58 |
| 2026-12-26 | The tables are flat, without month or day headings | The headings of the columns sort all rows, and a sorted table has no months to group by. The first order is the one of the phone list | None | Item 58 |
| 2026-12-26 | The entry row and the form in the side panel share one draft, and only one of them is on the screen | What was typed in one is in the other, and nothing is lost | None | Item 58 |
| 2026-12-26 | Opening a record moves the focus to its title, and Escape or Close moves it back to its row | Without a mouse, a panel at the other side of the page would need many Tabs | ui-registry.md | Item 58 |
| 2026-12-26 | A category opens in the side panel, beside the bars. Its month and the month of the list are one | "Categories beside their records" with the address and the screen that the phone has already | None | Item 59 |
| 2026-12-26 | The photo in the side panel opens over the whole window, with zoom and rotate | 400 px is enough to know a receipt, and not to read a faded one | ui-registry.md | Item 59 |
| 2026-12-26 | The section list of W-07 has General, Reminders, Categories, Export and Sync. Household and Budgets are pages of the sidebar | They have a row in the sidebar already. Two ways to one page, side by side, only make people wonder | None | Item 60 |
| 2026-12-26 | One side panel at a time. Ask hides an open record or form without closing it, and a record opened from an answer takes the place of Ask | ui-rules.md has one panel of 400 px. What was typed in a form stays | ui-registry.md | Item 60 |
| 2026-12-26 | The Ask panel stays open while going from list to list | "It pushes the content": the page beside it is there to be used | None | Item 60 |
| 2026-12-26 | "Six months" is this calendar month and the five before it, counted from today. "From March" in the electricity story became: higher for four months, then down | With dates counted from today, a fixed month would leave the window | packages/mocks | Item 61 |
| 2026-12-26 | The month in which groceries pass their budget is this month from the 20th, and the month before until then | A month that has just begun cannot be over, and exactly one month has to be | packages/mocks/src/expenses.ts | Item 61 |
| 2026-12-26 | The sample conflict is an expense at a hardware shop. It shows on Sync after signing in, which takes any email in sample mode | Sync asks for an account first, as in the real app | None | Item 61 |
| 2026-12-26 | `bun run screenshots` has its own Playwright config, and builds the sample household into `node_modules/.cache`, not into `dist` | An APK made after it must not get invented records | apps/web/playwright.screenshots.config.ts | Item 62 |
| 2026-12-26 | The pictures go to `apps/web/screenshots/<language>/<size>/` and are not committed | They are made again in about a minute, and generated output stays out of Git | .gitignore | Item 62 |
| 2026-12-26 | Ask reads the records directly for every question, not through `fetchQuery()` | A question asked just after the start failed in 4 of 72 tries: the first read was cancelled when the next bills were planned | apps/web/src/lib/askQueries.ts | Found in item 62 |
| 2026-12-26 | A focused control keeps 4.5 rem free above it and 9 rem below it, in windows at least 28 rem high | With the Tab key, rows went under the title bar, the tab bar and the Save button | packages/ui/src/styles/base.css |
| 2026-12-26 | In the wide layout the page and its panel are one `main`, and the title bar of a panel is not a second banner | A screen reader lists these parts, and two of the same kind say nothing | layout/StackShell.tsx |
| 2026-12-26 | The large amount field shows focus as a thicker line under it, not as an outline | It has no box, and the line is what makes it a field. It does not move the layout | AmountField.tsx |
| 2026-12-26 | After a failed opening, the database is closed so that the next read or save opens it again | A full phone closes it, and Dexie kept that error until a restart. "Free some space, then try again" did not work | packages/data/src/db.ts |
| 2026-12-26 | A row of a list puts its amount below the name when the longest word and the amount do not fit side by side | At 130 percent text a name broke inside a word: "Supermarke-t". Nothing changes at the usual sizes | ListRow.tsx |
| 2026-12-26 | The version is only in `apps/web/package.json`. Gradle and Settings read it there | Two places would differ one day | android/app/build.gradle, AboutSettings.tsx |
| 2026-12-26 | A release is built with `bun run release:android` or `release:web`. The script sets the modes itself and refuses without a project, a contact address or a key | An `.env.local` copied from the example would put sample data in a release | infra/scripts/release.ts |
| 2026-12-26 | The contact address of the privacy notice is `VITE_CONTACT_EMAIL` | The repository is public, and the address is not chosen yet | architecture.md |
| 2026-12-26 | The privacy notice says that deleted records stay on the server, marked as deleted | It is how sync works. Item 73 erases them from inside the app | packages/i18n/src/resources/en/privacy.ts |

---

## Open Questions

| # | Question | Owner | Needed by |
|---|---|---|---|
| 1 | Logo, and a last check of the app ID `com.listbud.app` (the name ListBud is decided) | Team | Item 65 at the latest for the app ID |
| 2 | Team members and adviser for `project-overview.md` | Team | Before any submission |
| 3 | Which other Android phones will be used for testing? Since 2026-12-25 the everyday checks use an emulator, at the owner's request. A real phone, best a low-end one, is still needed for speed, the real camera and overnight reminders | Team | Item 04 |
| 4 | Is Dexie accepted as the local database, or does the project require SQLite? Item 22 is built with Dexie, as decided below. Another database would replace `packages/data/src/local/` and the `repository.ts` files; the screens would not change | Team, adviser | As early as possible |
| 5 | AI provider and monthly budget for Ask. It must support tool calls and not train on the data | Team | Item 54 |
| 6 | SMTP provider for account emails | Team | Item 47 |
| 7 | Where the browser version is hosted, and its address | Team | Item 65 |
| 8 | Sign in with Google as well as email? It needs a deep link back into the APK | Team | Item 47 |
| 9 | Budgets, export and the viewer role are additions to the brief. Keep them in version 1? | Team | Items 34, 35, 53 |
| 10 | Which families will try the app, and how is their consent recorded? | Team | Phase 12 |
| 11 | Check the two survey figures in `project-overview.md` against the PSA release | Team | Before any paper or pitch |
| 12 | May `@listbud/ui` import functions from `@listbud/domain`, not only types? `architecture.md` says types only, but `ui-registry.md` gives `Money` and `AmountField` jobs that need `formatPesos()` and `parsePesos()`. For now the app passes the functions in with `DomainHelpersProvider`. Allowing the import would remove that provider | Team | Any time; it works as it is |
| 13 | Must an expense show who added it? `ui-rules.md` (M-11) lists "added by", but the record only has "paid by". Adding it changes the data model, so decide before item 22 if possible | Team | Item 22 |
| 14 | Two cases of editing a bill where the rules may surprise someone. (a) An overdue, unpaid due date that was simply entered wrong stays after the date is corrected, because past periods are kept; today the way out is to delete the bill. (b) An amount typed for 28 December does not move along when the due date becomes 30 December. Should an edit replace a past period that is unpaid, and carry a typed amount to the new date of the same month? | Team | Before the family trial (Phase 12) |
| 15 | On Android, records that are only on the phone have no protection when the phone runs out of space: the WebView refuses persistent storage, so Android may clear the database. Choices: (a) keep Dexie and rely on sync, which protects only families with an account; (b) Dexie plus a copy of the records in the app's own files, which Android does not clear; (c) SQLite, which needs a new native plugin. Recommended: (b), before any real family uses the app. Goes together with question 4 | Team, adviser | Before Phase 12, best before Phase 9 |
| 16 | "Delete the household" is on the screen list of M-22 in `ui-rules.md` and in the roles table, but not in item 53 of the build plan. Item 73, after version 1, deletes an account and all household data. It cannot be undone for a whole family, and the photos need a job on the server, so it was left out. Is it needed in version 1? | Team | Item 62 |
| 17 | Ask may send a question and the names, dates and amounts it needs to an AI service once somebody is signed in. This is on by default, as `architecture.md` says, with a line on the Ask screen and a switch in Settings. Should ListBud ask for permission before the first time instead? | Team | Before an AI provider is connected |

---

## Filipino Strings Needing Native Review

_List i18n keys whose Filipino value is missing or machine-drafted. Remove them once reviewed._

- `settings:export`, `errors:backup` (item 35)
- `budgets` (item 34)
- `reports:category`, `reports:trend`, `reports:usage` (item 33)
- `home:spending.*Over`, `home:spending.chart`, `common:month`, `reports:byCategory`, `reports:smaller`, `reports:share`, `reports:empty.month` (item 32)
- `receipts:form` (photos in the forms)
- `receipts:viewer`, `receipts:done.deleted`, `errors:share` (item 31)
- `receipts:empty.noneFiltered`, `receipts:empty.allLinked`, `receipts:search`, `receipts:filter`, `receipts:tile` (item 30)
- Category names in `project-overview.md` (table of built-in categories)
- Bill statuses: Bayad na, Paparating, Malapit na, Lagpas na
- Tab labels: Home, Bills, Gastos, Resibo, Ulat
- Example strings in `code-standards.md` (`bills.ts`)
- Example questions for Ask in `architecture.md`
- `settings:account.wifiOnly`, `errors:files.needsConnection`, `errors:files.notSent` (item 51)
- All of `sync` (item 52)
- All of `household`, `errors:share.notCopied` (item 53)
- `welcome:records`, the codes in `welcome:account`, `settings:account`, and the new ones in `errors:account`, `errors:network` (item 47)
- `ask:draft`, `ask:emptyAdd`, and the Filipino words in `packages/agent/src/brain/drafts/` (item 42)
- The rest of the `ask` namespace: `ask:short`, `ask:empty`, `ask:cannot`, `ask:looking`, `ask:example.toPay`, `ask:example.budget` (item 41)
- `ask:answer.due.between`, `ask:answer.dueWhen` and the Filipino words in `packages/agent/src/brain/rules.ts` (item 40)
- `ask:answer` (item 39), `errors:ask.failed`
- `reminders:off`, `reminders:settings`, `reminders:noneComing`, `reminders:coming` (item 38)
- `reminders:request`, `reminders:notification` (item 37)
- `common:optional` (opsyonal), `common:notifications` (Mga abiso)
- `home`, `bills:paidOn`, `bills:pay`, `ask:example`, `expenses:detail` (item 15)
- `bills:toPay`, `bills:filter` (item 16), `bills:form` (item 17)
- Every `empty` key (item 11)
- The whole `welcome` namespace, `errors:email`, `errors:password`, `errors:inviteCode` (item 14)
- `common:leave`, `common:notBuilt`, `nav:add`, `nav:openSettings`, `bills:overdueCount` (item 12)
- `common:spoken`, `common:form`, `common:method`, `common:search`, `bills:repeat`, `bills:reminder` (item 10)
- **All of `packages/i18n/src/resources/fil/`** (item 07, machine-drafted). Look first at `errors.ts`, at `common.ts` under `day`, at "Sambahayan" for household, and at "pa ang kulang" for the balance
- `settings:account.askHere`, `settings:account.askHereHelp`, `ask:privacyOnline`, `ask:cannot.failed`, `ask:cannot.limit` (item 55)
- `bills:table` (item 57): Bill, Kategorya, Bayaran, Halaga, Kulang pa, Lagay
- `expenses:form.saveShort`, `expenses:table.total` (item 58): I-save, Kabuuan
- `settings:general` (item 60): Pangkalahatan
- `privacy`, `settings:about` (item 65). The privacy notice also needs somebody who knows RA 10173

---

## Device QA Log

| Date | Phone model | Android | Item | Camera and picker | Notifications | Notes |
|---|---|---|---|---|---|---|
| 2026-12-26 | Emulator, 720 x 1560, 2 GB | 17 | 65 | Take a photo, use it, still there after a restart | Five planned with Android at 09:00 on the right days, after notifications were allowed with adb | Release build, minified, 4 MB, signed with a throwaway key. Cold start 1.2 to 2.0 s in three tries. Household, expense, a bill through Ask, Privacy and Settings. No developer tools. Installed over itself, the records stayed |
| 2026-12-26 | Emulator, 720 x 1560, 2 GB | 17 | 64 | Take a photo and save it; the picker opens and Back closes it | Not tried this time, see 37 and 38 | WebView, debug build. Clean install, and an update that kept every record. Cold start 2.1 to 2.5 s in five tries. Android text at 130 percent in both languages: nothing wider than the screen on 15 screens. Two devices with Chrome and the stand-in project: records made without a connection on both sides were on both afterwards, none twice. Full phone: three faults found and fixed, see the notes |
| 2026-12-26 | Emulator, 720 x 1560, 2 GB | 17 | 63 | Not tried | Not tried | TalkBack 17, in English: swiped through parts of Home, Bills, Add a bill, Reports, Expenses, Receipts, Reminders, Ask, Household, Settings, Budgets and Categories, and read what it says in its log. Rows, chips, switches and amounts have a name and a role. Not done with a finger, by a person who uses it, or in Filipino |
| 2026-12-26 | Emulator, 720 x 1560, 2 GB | 17 | 43 to 53 | Not tried | After leaving a household, Android had no reminders planned | Filipino, larger text, with the stand-in project. Create an account, put the household online, invite. Copy reaches the clipboard, Share opens the sheet with the code. A second person joined from Chrome |
| 2026-12-26 | Emulator, 720 x 1560, 2 GB | 17 | 42 | Not tried | Not tried | Airplane mode, Filipino, larger text. A sentence filled in an expense. The shop that was typed was still there after the app was closed by force. Saved from the sheet. Fixed: a sheet that opened with the keyboard stayed short after it closed |
| 2026-12-26 | Emulator, 720 x 1560, 2 GB | 17 | 41 | Not tried | Not tried | Airplane mode, Filipino, larger text. The Ask button opens the sheet with the keyboard; field and Send stay above it. Sent with the key of the keyboard. Back closes the keyboard, then the sheet |
| 2026-12-26 | Emulator, 720 x 1560, 2 GB | 17 | 38 | Not tried | Another time moved the alarms of Android at once. After a refusal, "Open settings" opened the page of ListBud, and the reminders were back on return to the app | In Filipino with larger text |
| 2026-12-26 | Emulator, 720 x 1560, 2 GB | 17 | 37 | Not tried | Explanation, then the question of Android. A reminder for 09:00 came with the app closed, the screen locked and deep sleep forced (clock moved by hand), within the hour that Android allows. A tap opened the bill from a closed app, and Back went Home. After the payment the one on the screen was gone, and only those of the next month were left. After a restart of the phone the alarms were back within a minute, without opening the app. | Also in Filipino with larger text |
| 2026-12-25 | Emulator, 720 x 1560, 2 GB | 17 | 35 | Not tried | Not tried | CSV and backup reach the share sheet. A backup was chosen in Downloads and restored, and the photo on the phone found its receipt |
| 2026-12-25 | Emulator, 720 x 1560, 2 GB | 17 | 31b | Camera from a bill and from a payment: take, cancel | Not tried | Back closes the sheet, and asks before a photo is given up. The typed amount is still there after the photo |
| 2026-12-25 | Emulator, 720 x 1560, 2 GB | 17 | 30, 31 | A photo from before | Not tried | Grid, viewer, share sheet with the photo. Back closes the share sheet, then the viewer |
| 2026-12-25 | Emulator, 720 x 1560, 2 GB | 17 | 11 to 15 | Not tried | Not tried | WebView 149. Back closes the keyboard, a sheet, then the screen, asks before leaving a changed form, and leaves the app from Welcome. App icon, light status bar icons on navy, gallery in both languages and text sizes. Longest frame gap 33 ms in two runs |
| 2026-12-25 | Emulator at 720 x 1280 (360 x 640 px) | 17 | 20 | Not tried | Not tried | Add an expense from Home with real taps: 4 taps and an amount. With the keyboard open, 341 px are left: amount, the first row of categories and Save are visible. With a slow keyboard Android scrolled the amount under the title bar; fixed and tried 10 times |
| 2026-12-25 | Emulator, 720 x 1560, 2 GB | 17 | 16 to 21 | Not tried | Not tried | Airplane mode, Filipino, larger text. Larger text survives a restart. Back closes the keyboard, the sheet, then the screen |
| 2026-12-25 | vivo V2038 (6 GB) | 13 | 04 | Works: take, choose, cancel, and take or cancel after Android closed the app | Arrived within seconds of its time | WebView 159. File write, read and delete work. Network shows Wi-Fi; offline not tried on the phone |

### Item 64: What a Person Still Has to Check

On two real Android phones, one of them cheap. Add a row above for each phone.

- [ ] Install the APK. Note the time from the tap on the icon to Home.
- [ ] Airplane mode: add a bill, a payment and an expense, close the app from the list of recent apps, open it again.
- [ ] Camera with a real receipt: the text can be read after zooming in. Then the photo picker.
- [ ] Reminders: set one for the next morning, lock the phone, and leave it for the night. Note when it came. This also finishes item 37.
- [ ] Phones that stop apps in the background (vivo, Oppo, Xiaomi, realme): the same after swiping the app away.
- [ ] Back button on a form, a sheet and a photo.
- [ ] The largest text of Android, and "Larger text" in Settings.
- [ ] Filipino on every tab.
- [ ] Both phones in one household, on the real project: one on mobile data with "Send photos on Wi-Fi only" turned on.

---

## Notes

_Add notes here as the build progresses: workarounds, patterns, anything that differs from the context files._

- 2026-12-25: What was checked while writing the context files, in a scratch project outside this repository. Money, date, repeat, status, outbox, mapper, capture machine and amount check samples were type-checked with TypeScript 7.1.2 and tested. Date tests passed in Manila, Los Angeles and Auckland time. The SQL for households, expenses, invites, receipt storage and the Ask limit ran in PGlite with stand-ins for Supabase's own schemas, with an owner, a member, a viewer and a stranger. `prepareImage()` ran in Chrome on a 12-megapixel photo: the GPS data was gone, the rotation was right, and the file was about 630 KB. The tokens and class recipes compile with Tailwind 4.3.5, and the ₱ sign was checked in the font files. A throwaway Home screen at 360 px had no findings in Impeccable's detector.
- 2026-12-25: What was **not** checked: anything on a physical phone, a real Supabase project, and the Edge Function outline. The push, pull, upload, camera, file store and notification samples were type-checked against the real packages but not run. Items 04, 28, 37, 43 to 51 and 54 do that.
- 2026-12-25: The repository has no remote yet, so each item is a branch merged into `dev` locally instead of a pull request. `tooling/typescript/base.json` was written in item 01, because the empty packages cannot be typechecked without it.
- 2026-12-25: `check:deps` also fails on packages that are used but missing from a `package.json` (the hoisted layout hides them), on `@capacitor/*`, `@supabase/supabase-js` and `recharts` outside their folders, and on relative imports that leave a package. A package gets its `test` script together with its first test.
- 2026-12-25: Impeccable 4.13.20 is installed for this project with its Claude Code hook. It checks UI files after each edit and once at the end of a session.
- 2026-12-25: `tokens.css` was added in item 03, copied from `ui-tokens.md`, because the first page needs the canvas colour. The other style files follow in item 05.
- 2026-12-25: The web manifest has no `icons` yet, since the files do not exist. Put back the `icons` block from `library-docs.md` in item 11.
- 2026-12-25: Without `VITE_` variables the app uses sample data, with mock devices in development and `auto` in a build. A misspelled mode stops the app at start.
- 2026-12-25: Item 04 was checked in Chrome with mock and real browser adapters: photo, picker, cancel, file, network on and off. It was then checked on a phone, see the Device QA Log. The debug APK builds, and its merged manifest has no backup and no exact-alarm permission.
- 2026-12-25: `Result` and `AppError` were added to `@listbud/domain` in item 04, because every adapter returns them. Logging still comes in item 06, so adapters pass errors on and do not log them yet. The `errors:` keys they use need texts in item 07.
- 2026-12-25: The device check screen is temporary and for developers, so its text is in English only. In a build it shows only with `VITE_ENABLE_GALLERY=true`.
- 2026-12-25: The notification icon `ic_stat_listbud` arrives in item 11. Until then Android shows its own info icon.
- 2026-12-25: The camera leaves its original photo in the app's cache folder. Item 27 should delete it once the prepared image is saved, because it still holds the GPS data.
- 2026-12-25: Item 05 was compared with `DESIGN.md` by script, in Chrome with the network off and on the phone: 27 colours and 17 type styles, no differences. `display` and `quote` are left out on purpose, see ui-tokens.md.
- 2026-12-25: `check:design` reports the 10 px `badge` size on `/dev/tokens`. Accepted there, because `DESIGN.md` sets that size. The rule stays on, so it still finds small text elsewhere. Use `badge` for decoration only.
- 2026-12-25: The type `BillStatus` was added to `@listbud/domain` in item 05, because `tokens.ts` needs it.
- 2026-12-25: `dueDatesUntil()` and `billPeriodId()` were added in item 06, copied from architecture.md, because the sample repositories create periods. `billStatus()`, editing a bill and the full set of date tests are still item 23.
- 2026-12-25: `packages/data/src/repositoryContract.ts` holds the tests that every set of repositories must pass. Item 22 runs them against the local database. Undo after a delete is not in the interfaces yet (item 25).
- 2026-12-25: Sample receipt pictures are SVG text drawn from the records. The receipt screens (items 19 and 28) have to put them in the file store in sample mode. `StoredFile` and `SyncStateRow` come with the database in item 22.
- 2026-12-25: `I18nKey` and `ErrorKey` come from the English resources. `AppError.messageKey` and every schema message use them, so an error without a text does not compile.
- 2026-12-25: Item 07 was checked in Chrome at 360, 390 and 430 px in both languages, with larger text and offline, and on the vivo V2038: the choice survives a full restart. The preferences store holds the language only; larger text and reduced motion are saved from item 20.
- 2026-12-25: The initial JavaScript is 157 KB gzipped, of a budget of 300 KB.
- 2026-12-25: The shadcn CLI was used only to print its source. It wanted to install `cn` and `next-themes`, which are not on the approved list.
- 2026-12-25: Item 08 was checked in Chrome at 360, 390, 430 and 1280 px, offline, in both languages, with larger text, by keyboard and by dragging, and on the vivo V2038. `check:design` found nothing on `/dev/gallery` (it had time for 20 of 46 controls), and Impeccable's alignment check found nothing.
- 2026-12-25: Item 09 was measured in Chrome: amount 302 ms, sheet 265 ms in and 330 ms out, side panel about 300 ms, badge under 200 ms, and everything within 55 ms with either reduced-motion setting. **Open:** the frame rate on the phone was not measured, because its screen was off. Do it with the gallery check at the end of Phase 1. In desktop Chrome the first sheet after a load skips about 150 ms of frames; later ones do not.
- 2026-12-25: Item 10 was checked in Chrome at 360, 390, 430 and 1280 px, in both languages, with normal and larger text, and by keyboard. Not yet on the phone (its screen was off); do it with item 13. The 10 px LabelBadge is the known `check:design` finding.
- 2026-12-25: Hidden screen-reader text is absolutely positioned. Inside something that scrolls sideways it widens the page unless a parent is `relative`. `Money` and `DataTable` are.
- 2026-12-25: The unused template images `splash.png` and `ic_launcher_foreground.xml` were removed. The app icon, the splash and the notification icon still have to be seen on the phone (its screen was off).
- 2026-12-25: `billStatus()` was added in item 12, copied from architecture.md with its tests, because the Bills tab counts overdue bills. Item 23 still owns the bill cycle.
- 2026-12-25: The router's memory history never asks a blocker on the way back. Tests of `UnsavedChangesGuard` need `createBrowserHistory`.
- 2026-12-25: Android back, the keyboard and the status bar icons are tested with the mock device only. They still have to be tried on the phone.
- 2026-12-25: A tab keeps its scroll position. Its filters are kept once a screen has filters, from item 16.
- 2026-12-25: The detector's one finding on the gallery is the 10 px "Sample data" badge, which DESIGN.md sets (accepted in item 10).
- 2026-12-25: Phase 1 is complete in the browser. Still to be tried on the phone, with its screen on: motion frame rate, the gallery in both languages and sizes, Android back, the keyboard hiding the Add button, light status bar icons on navy, the app icon and the splash.
- 2026-12-25: In sample mode a new household lasts until the app reloads; then the Reyes household is back. Item 25 saves it.
- 2026-12-25: The detector's one finding on M-01 is the accepted 10 px "Sample data" badge.
- 2026-12-25: Item 15 was checked in Chrome at 360, 390, 430 and 768 px in both languages, with normal and larger text, for the sample household and a new one.
- 2026-12-25: Still open on Home: `BudgetBar` comes with budgets (item 34), and a month in `StepChart` opens Reports once it has a month picker (item 32).
- 2026-12-25: The waiting Phase 1 phone checks were done on the emulator. It uses the computer's graphics card, so its smoothness says nothing about a cheap phone. The Phase 1 checkpoint on a real phone, and the demo to the team, are still open.
- 2026-12-25: The emulator is called `listbud` and keeps its data in `D:\Android\avd`. Start it with `emulator -avd listbud`. Close it before running browser checks on a computer with 16 GB of memory.
- 2026-12-25: Item 16 was checked in Chrome at 360, 390, 430 and 768 px in both languages, with normal and larger text. The "No bills match" state cannot be reached with the sample household yet; test it in item 18, by paying the overdue bill.
- 2026-12-25: A tap on an older bill opens the bill, not that month. Item 18 decides how an older period opens.
- 2026-12-25: Item 17 was checked in Chrome at 360, 390, 430 and 768 px in both languages, with normal and larger text. The photo of M-06 is not there yet, because a photo cannot be kept safely before the image pipeline (item 27). Add it with item 28.
- 2026-12-25: A bill can be edited at `/bills/$billId/edit`. The menu that opens it comes with item 18.
- 2026-12-25: Item 18 was checked in Chrome at 360, 390, 430 and 768 px in both languages, with normal and larger text. The "No bills match" state is now tested, by paying the overdue bill.
- 2026-12-25: The photos of M-07 and M-08 (receipts of a bill, proof of a payment) come with items 27 and 28.
- 2026-12-25: Undo of a delete saves the old record again. Item 25 has to keep that working on the local database, with the sync columns.
- 2026-12-25: After a resize a Recharts chart needs a moment to redraw (about 200 ms on a slow phone). A layout check has to wait for it.
- 2026-12-25: The TrendLine file is 114 KB gzipped. It is not part of the first load.
- 2026-12-25: Item 19 was checked in Chrome at 360, 390, 430 and 768 px in both languages, with normal and larger text.
- 2026-12-25: M-11 leaves out "added by" (open question 13). A tap on the photo does nothing until the receipt viewer (item 31).
- 2026-12-25: The list of expenses draws every row. Measure it with a year of records in item 25, and show older ones in parts if it is slow.
- 2026-12-25: In jsdom a sheet never finishes closing, so the page stays hidden for getByRole. Look inside `main` with `hidden: true`.
- 2026-12-25: Item 20 was checked in Chrome at 360, 390, 430 and 768 px in both languages, with normal and larger text, and on the emulator.
- 2026-12-25: **Still open for item 20:** a person other than the builder has to add an expense from Home in under 15 seconds. A script needed 6 seconds, waiting included.
- 2026-12-25: The draft of an expense is lost when the app closes. Item 25 keeps it on the device. The photo of M-10 comes with items 27 and 28.
- 2026-12-25: To try a slow keyboard on the emulator: `adb shell am force-stop com.google.android.inputmethod.latin`, then open the app and a form.
- 2026-12-25: Item 21 was checked in Chrome at 360, 390, 430 and 768 px in both languages, with normal and larger text. After a restart the larger text is there from the first drawing.
- 2026-12-25: Settings has a developer switch to use the sample household as owner, member or viewer.
- 2026-12-25: Item 22 was also tried in Chrome with `VITE_DATA_MODE=local`: household, expense, reload, all there. With 4,001 expenses Home opens in 0.2 s; the list of all dates takes 2.3 s, because it draws every row. Item 25 has to load it in parts.
- 2026-12-25: **For item 25:** on Android the `started` preference survives when Android clears the web storage, but the database does not. The app must then not open Home without a household. Decide from the database, not from the preference.
- 2026-12-25: Chrome said no to `navigator.storage.persist()` on a new profile, which is normal. Check the answer of the Android WebView in item 25.
- 2026-12-25: Item 23 was checked in Chrome in both languages: bill list, bill detail and Home. In sample mode the engine now adds 8 bills for January and February at the start.
- 2026-12-25: Item 24: the totals of an invented household of 28 records were worked out with a separate Python script and exact decimals, and match to the centavo. Nobody has checked them in a spreadsheet yet. The records are a CSV at the top of `packages/ledger/src/workedOut.test.ts`, ready to paste into one.
- 2026-12-25: Item 25 was walked through in Chrome on the real database, with a reload after every save: household, bill, part payment, deletes with undo, edits, expense, categories. On the emulator an expense and a draft survived a force-stop. With 4,001 expenses the undated list opens in 0.4 s; it was 2.3 s.
- 2026-12-25: `navigator.storage.persist()` answers false in the Android WebView. See open question 15.
- 2026-12-25: **Correction about `check:design`.** The detector opens the app with an empty profile, so every address except `/welcome`, `/sign-in` and `/dev/...` sent it to Welcome. Runs on other screens before item 25 checked Welcome only. In item 25 it scanned the real screens through `--cdp`, in a Chrome that had passed Welcome: Home, bills, bill detail, bill form, expenses, expense detail, expense form, settings, categories and sign-in. It reported three covered texts on bill detail, which are the chart's table for screen readers and not visible, and a hint about heading sizes, which DESIGN.md sets. `bun run check:design` itself still sees only Welcome.
- 2026-12-25: Item 26: four Playwright flows pass with the network off, and found nothing to fix in the app. In a browser the very first visit still needs a connection, to fetch the app; the APK does not. The household, bill, part payment and expense were repeated on the emulator in airplane mode from a clean install, and were there after a force-stop. Not yet repeated on a real phone.
- 2026-12-25: Item 27: in Chrome an invented photo of 4000 x 3000 pixels and 2.8 MB, stored sideways and with a GPS position, became 1500 x 2000, 275 KB, upright and without EXIF in 0.25 s. It is a Playwright test now. On the emulator the camera, the preparation (0.2 s) and the deleting of the original were checked, but its camera takes only 1280 x 960. **Still open:** a real 12-megapixel photo on a real phone, for the 2 seconds in `code-standards.md`.
- 2026-12-25: The camera's original is in the app's own external `Pictures` folder, not in the cache folder as noted above. Item 27 deletes it.
- 2026-12-25: Item 28: on the emulator, taking a photo, closing the camera, choosing a photo and closing the picker were checked. A photo also came back after the app was killed while the camera was open. In Chrome: the sheet, the dialog, a dropped PDF and a text file that says it is a photo. **Not seen on a device:** a refused camera permission, because Android never asks for one (see `library-docs.md`). A test covers its text.
- 2026-12-25: `PhotoShell` let a long receipt run off the bottom of the screen. Fixed in item 28.
- 2026-12-25: M-13 shows only the photo until item 29. Leaving it keeps the photo in memory, so item 29 has to ask before it is given up.
- 2026-12-25: Item 29: checked in Chrome in both languages at 360, 390 and 430 px and with large text, and on the emulator: double tap, moving the photo, save for later, and the original deleted. **Not checked:** a pinch with two real fingers, and `/impeccable polish` was not run.
- 2026-12-25: Photos in the forms are done on feat/31b-photos-in-forms: "Add a photo" in M-06, M-07, M-08 and M-10. Checked in Chrome at 360, 390 and 430 px in both languages and with larger text; the detector found nothing. Checked on the emulator with its camera: take, cancel, Back, "Keep the photo", a photo on a bill and one with a payment. **Not checked:** "Choose photo" from a form on Android, Back with the full on-screen keyboard open (the emulator showed only the small toolbar of a physical keyboard this time; items 11 to 21 did check it), and a real phone.
- 2026-12-25: For item 30: a receipt can be linked to a record that is gone, after a deleted expense or a changed due date. Show it under "Not linked yet". Thumbnails of the sample household need their `.thumb` names in `withSampleImages()`.
- 2026-12-25: The repository now has a remote, https://github.com/Leobert-0/listbud, with `dev` and `main`. From here on an item can be a pull request. `dev` is the default branch. **Still to do on GitHub:** the description.
- 2026-12-25: Item 30 was checked in Chrome at 360, 390 and 430 px in both languages, with normal and larger text. The detector had only its known hint about heading sizes. The waiting-to-upload and downloading tiles are in the gallery; the app shows them once photos are uploaded (item 52).
- 2026-12-25: At 360 px with larger text, a word such as "Supermarket" can break before its last letter on a tile. It is still readable.
- 2026-12-25: From item 30 on, every branch starts from the one before it, because the items need each other. Merge them into `dev` in the order of their numbers.
- 2026-12-25: Item 31 was checked in Chrome at 360, 390 and 430 px in both languages, with normal and larger text, and the detector found nothing. Items 30 and 31 were also checked on the emulator with a saved camera photo: the small photo in the grid, the viewer, the share sheet, and closing that sheet. **Not checked:** a pinch with two real fingers, sending the photo to another app, and a PDF.
- 2026-12-25: M-15 has no way to move a receipt from a wrong record to another one, because `ui-rules.md` has only "Delete" in its menu. The way out is to delete the photo and add it again. Worth a decision.
- 2026-12-25: The emulator can stop at its start with a question about sending a crash report. `emulator -avd listbud -no-window -no-metrics -crash-report-mode never` starts without it, and sends nothing.
- 2026-12-25: Item 32 was checked in Chrome at 360, 390 and 430 px in both languages and with larger text, and the detector found nothing. A month tapped on Home opens in Reports. **Left for their own items:** opening a category (33) and the "Budgets" part of M-16 (34). **Not checked:** on the emulator, because nothing in it is native.
- 2026-12-25: Tests of whole screens wait up to 3 seconds for something to appear, and may take 15 seconds. Loading the charts for one screen held up the next test for just over the usual second.
- 2026-12-25: Item 33 was checked in Chrome at 360, 390 and 430 px in both languages and with larger text. With 12 months, every second month has its name under the chart, so that the names fit. **Not checked:** on the emulator, because nothing in it is native.
- 2026-12-25: The dev server does not always see a route file in a new folder. If a new route is "not found", restart it: that writes `routeTree.gen.ts` again.
- 2026-12-25: Item 34 was checked in Chrome at 360, 390 and 430 px in both languages and with larger text. This also finishes the "Budgets" parts of Home (M-04) and Reports (M-16). **Not checked:** on the emulator, because nothing in it is native.
- 2026-12-25: Item 35 "Done when": a CSV with ñ, ₱, a quote, two lines in a cell and a formula was opened in Excel for Windows. The letters, dates and amounts were right, and the formula stayed text. A backup was restored on the emulator through the Android file list, after its database was deleted: the total was the same, and the photo that was still on the phone was back with its receipt. The same is tested for the whole sample household. **Not checked:** Google Sheets, because that needs a Google account.
- 2026-12-25: Excel reads a long reference number as a number, so it shows `1.23E+10` and drops zeros at the start. The CSV and the backup have the full number.
- 2026-12-25: For item 47: the server may already know the household and the record IDs of a restored backup, when that household was signed in before. `create_household` has to handle this.
- 2026-12-26: From item 36 on, the branches start from `dev` with item 35 in it (pull request 7), and each one starts from the one before it. Merge them in the order of their numbers.
- 2026-12-26: Item 36 has no screen. Only the 50 soonest reminders are planned; item 37 plans again whenever the app is opened.
- 2026-12-26: **Item 37 needs a person:** put the app on a real phone, add a bill that is due in 3 days, lock the phone for a night, and look after 10 in the morning. Do the same with a bill that is paid: nothing may come. The emulator does not have the battery savers of phone makers. Android may show a reminder up to an hour after its time, because exact alarms are not requested.
- 2026-12-26: The emulator's clock can be moved without root: `adb shell settings put global auto_time 0`, then `adb shell cmd alarm set-time <milliseconds>`. Turn `auto_time` on again afterwards.
- 2026-12-26: The detector's one finding on Reminders and Home is the accepted 10 px "Sample data" badge.
- 2026-12-26: Item 39 has no screen. The answers in both languages are tested in `apps/web/src/lib/askAnswers.test.ts`, because `@listbud/agent` may use `i18n` for types only.
- 2026-12-26: Item 41 was checked in Chrome at 360, 390, 430, 1024 and 1440 px in both languages and with larger text. The detector's one finding is the accepted "Sample data" badge. **Left for item 55:** the line about privacy on M-21 has no link yet, because the setting "Ask on this device only" comes with the remote answers. The line must change then too: it now says that everything stays on the device.
- 2026-12-26: `AskProvider` is above the router, so nothing shows a loading screen for it. A text namespace that is not loaded yet would leave the page empty.
- 2026-12-26: Item 42 was checked in Chrome at 360, 390, 430, 1024 and 1440 px in both languages and with larger text. `apps/web/src/lib/askDrafts.test.ts` has the sentences that become a form, and 18 that must not. A photo cannot be added on the form in the conversation; it can be added on the record afterwards.
- 2026-12-26: **Item 43 needs a person:** the online project, with the steps in `supabase/README.md`. Docker is not on this computer, so `supabase start` and `supabase db reset` were not tried. `@supabase/supabase-js` and the client come with item 47, the first item that signs in.
- 2026-12-26: The Supabase CLI offers an experimental local stack (`SUPABASE_EXPERIMENTAL_STACK_ENABLED=1`). Not turned on: it is a choice for the team.
- 2026-12-26: Item 44 was checked in PGlite: every migration from zero, the columns against the domain schemas, and every record of the sample household. **Not done:** `supabase db reset` on the real stack, and `packages/sync/src/database.types.ts`, because `supabase gen types` needs Docker or the online project. Make it with `bunx supabase gen types --remote > packages/sync/src/database.types.ts` when the project exists.
- 2026-12-26: For item 47: before anyone signs in, a member has a ULID as `userId`, and `paidBy` uses it. The server wants the ID of the account. Signing in has to replace it in the members, the payments and the expenses.
- 2026-12-26: Item 45: six rules were broken on purpose (a table everybody reads, a viewer who writes, a member who sets budgets, default rights left on, no Row Level Security, a used code that works again), and tests failed for each. Two owners who leave at the same moment are kept apart by a lock that PGlite cannot test. Try it on the real stack.
- 2026-12-26: For item 47: when `create_household` says that the ID is taken, the records on the device came from a household that this person is not in. They need new IDs before they can be sent.
- 2026-12-26: Item 46 was tested in PGlite with a small copy of the storage tables, so the rules are checked but the storage service is not. Its limits for size and type have to be tried on the real project: a file of 6 MB, a PNG, and the same path twice.
- 2026-12-26: Item 47 was tried in Chrome with two people against `bun run fake:cloud`, at 360, 390 and 430 px, in both languages and with larger text. **Needs a person:** the same steps on the real project, with real emails: a new account, a code that is too old, a new password, and signing in again after a night.
- 2026-12-26: An account can be in several households. The app opens the one that was joined last. Changing between them is not in version 1.
- 2026-12-26: Items 48 to 50 were tried with two browsers against `bun run fake:cloud`: a new phone showed the records 0.4 seconds after opening, and an expense that was saved without a connection arrived after it came back.
- 2026-12-26: Solved in item 52: when a pull replaces a record while its edit form is open, saving the form would overwrite the newer version without a conflict.
- 2026-12-26: Item 51 was tried with two browsers against `bun run fake:cloud`: a photo from one showed on the other, the small one in the grid and the large one when it was opened. **Needs a person:** the same on the real project, with a photo from a phone on mobile data and "Send photos on Wi-Fi only" turned on.
- 2026-12-26: Item 52 was tried with two browsers against `bun run fake:cloud`: both changed the same expense, one without a connection. The later one got the notice, compared both versions, chose "Use mine", and the other phone got it. The same with a form that was open while the newer version came. Looked at in 360, 390, 430, 1024 and 1440 px, and in Filipino with larger text. **Not checked:** the emulator. **Needs a person:** the same on the real project.
- 2026-12-26: Item 53 was tried with two people in Chrome and with the emulator and Chrome together, against `bun run fake:cloud`: invite, copy, share, join, change a role, remove, leave. After a removal and after leaving, the database of the phone was empty and Android had no reminders left. **Needs a person:** the same on the real project.
- 2026-12-26: Bug found in item 53, older than it: after "Clear this device" the reminders of the household stayed planned, because clearing the query cache does not read again what stays on the screen. Fixed in `useAfterSignIn.ts` (`resetQueries`).
- 2026-12-26: The emulator reaches the stand-in project with `adb reverse tcp:54321 tcp:54321` and a build with `VITE_SUPABASE_URL=http://localhost:54321`. Android allows plain http to localhost in the WebView.
- 2026-12-26: Item 54: `index.ts` was type-checked and started with Deno 2 (`npx deno`, outside the project). A session signed with the key of the project gets through, another key, an old session and no session get 401. The log had only the status and the time. **Needs a person:** the AI provider with its key and monthly limit (question 5), and `supabase functions deploy ask`.
- 2026-12-26: Item 55 was tried in Chrome against `bun run fake:cloud --ask`, where a few fixed lines take the place of the model: an answer with its record, a made-up amount that did not reach the screen, no connection, and the switch in Settings. 360, 390 and 1024 px, English and Filipino with larger text.
- 2026-12-26: Item 56: the 40 questions are in `apps/web/src/test/askQuestions.ts`, with answers read from the sample records by hand. `askSafety.test.ts` lets a model give each true answer, and 47 false ones to every question: none is shown. Two holes were found this way, both closed: names that contain an amount, and "I have paid Meralco" (the status "paid" counted as a name). **Needs a person:** the same questions with the real model, once there is one, and the Filipino word lists in `modelText.ts` need a native reader.
- 2026-12-26: `scrollTo()` returns a promise in new versions of Chrome. An effect must not return it: `useEffect(() => element.scrollTo(...))` stops the app when it cleans up.
- 2026-12-26: jsdom has no width. A test of the wide layout calls `installWidth()` and `setWidth(1440)` from `src/test/setWidth.ts`.
- 2026-12-26: Item 57 was checked in Chrome at 390, 1024, 1280 and 1440 px, and at 360, 1024, 1280 and 1440 px in Filipino with larger text. It was not checked on a tablet or on the emulator.
- 2026-12-26: In the wide layout the list stays on the screen while a form saves. `useRefresh({ whenShown: true })` leaves the reading to the next screen on a phone, but reads at once when it is wide.
- 2026-12-26: Item 58 was checked in Chrome at 390, 1024, 1200, 1280 and 1440 px, in both languages and with larger text. Three expenses, opening one and going back were done with the keyboard only, on a build without a connection. Not checked: a tablet, and a screen reader.
- 2026-12-26: **Correction about the detector, again.** The runs for Reminders and Home, for item 41 and for item 57 were given an address, so they scanned Welcome only: that is where the "Sample data" badge is. The real screens were scanned now through `--cdp`: 16 at 1440 px and 10 at 390 px. It found nothing but its hint about heading sizes on Receipts and Reminders. A sample build needs `VITE_DATA_MODE=sample`.
- 2026-12-26: On the very first visit the service worker does not control the page yet. Opening a screen without a connection then reloads the page once. Records and drafts stay, because they are on the device.
- 2026-12-26: Item 59 was checked in Chrome at 390, 1024, 1280 and 1440 px, in English and in Filipino with larger text. The photo of a form now has Rotate as well, because it is the same view.
- 2026-12-26: Item 60 was checked in Chrome at 390, 1024, 1100 and 1440 px, in English, and in Filipino with larger text at 1024 px. The Sync section was not seen: it needs somebody who is signed in.
- 2026-12-26: Item 61: the six months were checked in Chrome at 390 px in both languages (Home, Reports, Electricity, Budgets, Receipts, Sync) and at 1440 px in English. A script made the household for 288 days in 2026 to 2028: groceries were over in exactly one month each time.
- 2026-12-26: Electricity shows ₱0.00 "spent so far" and its line falls to zero while the bill of this month is not paid. Reports count what was paid. This follows the rule, but may read as "no bill"; worth asking a tester.
- 2026-12-26: Item 62: 80 pictures were made and looked at: numbers 1 to 18 and 20 to 23, in both languages and sizes. The spec also fails on an error in the console and on a screen that is wider than its window. Number 19, the notification on the lock screen, was taken on the emulator by moving its clock. To take it again: `adb shell locksettings set-disabled false`, the clock as in the note of item 37, and `adb exec-out screencap -p`.
- 2026-12-26: The wide Ask page had its Clear button and its question field at the width of a phone. `tailwind-merge` does not know `max-w-phone`, so a second `max-w-` beside it does not replace it.
- 2026-12-26: On a lock screen the title "3 araw na lang bago ang bayaran ng Rent" is cut before the name of the bill. **Needs a native speaker:** a title that starts with the name.
- 2026-12-26: Item 63 was checked by script on the sample build. axe-core (run from outside the project, not a dependency) on 34 screens at 390 px, at 360 px and 1024 px in Filipino with larger text, at 1440 px, and at 200 percent zoom in Filipino: no contrast, name or overflow failures. What it still reports appears only while a menu or dialog is open and the page behind it is hidden. A second script went through each screen with the Tab key at three sizes. The Impeccable detector ran on 20 screens at 390 and 1440 px.
- 2026-12-26: Accepted detector finding: `flat-type-hierarchy` on Receipts and Reminders. The sizes 16, 18 and 20 px come from `DESIGN.md`.
- 2026-12-26: Fixed in item 63: focused rows under the bars, sort buttons narrower than 48 px, an empty heading on the wide page for a draft, a second banner, buttons outside `main`, an English key name after "Notifications", and "1990 pesos over 7990 pesos" read without a pause on Budgets.
- 2026-12-26: **Needs a native speaker:** every Filipino string, starting with the review list above. Item 63 is ticked after that.
- 2026-12-26: Item 64, the full phone: the disk of the emulator was filled with an empty file. Fixed: (1) after "Your phone is full", saving failed until a restart, also with space again; (2) a photo that did not fit said "Try again" in place of "Your phone is full"; (3) such a photo left its first part behind, which the app would have shown as the whole one. Afterwards, on the emulator: the message, the typed amount and the photo stay, and the same button saves once there is space.
- 2026-12-26: To fill the emulator: `adb shell fallocate -l <size> /data/local/tmp/fill`, and keep writing small files, because Android empties caches to make space. Delete them afterwards.
- 2026-12-26: Airplane mode does not cut `adb reverse`. To try the app without the stand-in project, use `adb reverse --remove tcp:54321` as well.
- 2026-12-26: A change from another device can take up to a minute to show while the app is open. It took 49 s once.
- 2026-12-26: Item 65, the release gates. Checked: no secret key in the repository, the APK or the browser build (`check:secrets`, also on the unpacked APK); access tests pass, on PGlite and not yet on the real project; developer and sample tools do not show in the release build and `/dev` pages refuse; records survive an update. **Open:** the name of the AI provider in the privacy notice (question 5) and a legal read of it; SMTP (question 6); one restored backup of the real database; a native speaker; hosting (question 7); item 73 for the Play Store.
- 2026-12-26: The privacy notice says that the server is in Singapore. If the project is made in another region, change `privacy:server`.
- 2026-12-26: `versionCode` is still 1. It goes up with every APK that leaves the team.
