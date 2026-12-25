# Project Overview

Read this file first in every session. It defines what ListBud is, who uses it, which screens exist, how the core flows work, and what is in and out of scope for the current build. If anything in another context file contradicts this file, this file wins for product questions and `architecture.md` wins for technical questions.

---

## About the Project

ListBud is a Household Expense and Bill Management System. It helps a family record what it spends, keep track of monthly bills, store photos of receipts, and see what is due next. It is a web app that also installs on Android phones, and it keeps working without an internet connection.

The app is named **ListBud** (decided 2026-12-25; it was "HomeLedger" before). In code the name is `listbud`, and the app ID is `com.listbud.app`. The app ID cannot change after the first Play Store upload.

| Role | Name | Background |
|---|---|---|
| Member | _[Add name]_ | _[Add role]_ |
| Member | _[Add name]_ | _[Add role]_ |
| Member | _[Add name]_ | _[Add role]_ |
| Adviser | _[Add name]_ | _[Add department or course]_ |

The product has four parts. All of them live in this repository.

1. **The app.** One React app built with Vite and TypeScript. It runs in any modern browser and is packaged as an Android APK with Capacitor. The same screens serve both.
2. **The local store.** A database and a file store on the device. Every bill, expense, payment and receipt photo is saved here first, so the app never waits for the network.
3. **The cloud backend.** Supabase: PostgreSQL for the records, Supabase Storage for receipt images, Supabase Auth for accounts, and one Edge Function for the AI assistant. Records sync when a connection is available.
4. **Ask.** A chat assistant inside the app. The person types a question such as "When is my electricity bill due?" and gets an answer taken from the household's own records. Common questions work offline.

### Current build target

**Version 1: a working app with offline storage, receipts, reminders, sync and Ask** (build-plan Phases 0 to 12). Screens are built first with sample data and checked by eye. Local storage comes next, then Supabase. Anything that needs a server sits behind an interface, so the app is usable before the backend exists.

---

## The Problem It Solves

Families keep bills in drawers, chat threads and memory. That makes three things hard: knowing what is due, proving what was paid, and seeing where the money went.

- Filipino families spent an average of ₱321,850 in 2025 (Philippine Statistics Authority, preliminary 2025 Family Income and Expenditure Survey, as reported by SunStar on the August 2026 release).
- Food and non-alcoholic drinks took 33.3 percent of that spending. Housing, water, electricity, gas and other fuels took 21.6 percent (same survey, as reported by Metrobank Wealth Insights).
- Paper bills and thermal receipts fade, get lost, or sit with one family member while another needs them.
- Bills arrive on different days, from different companies, in different forms. A missed due date can mean a penalty or a disconnection notice.
- Signal is not reliable everywhere, so an app that needs a connection to save an expense gets abandoned.

ListBud puts the due dates, the proof of payment and the spending record in one place that every family member can open, online or not.

_Before this goes into a paper, check both figures against the PSA release itself and add findings from the team's own interviews or survey._

### Why an app instead of a notebook or spreadsheet

| Household task | With paper or a spreadsheet | What ListBud does |
|---|---|---|
| Remember a due date | Someone checks the bill on the fridge | Sorts bills by due date and sends a reminder 3 days before, 1 day before and on the day |
| Prove a bill was paid | Search for the receipt | Opens the photo attached to that payment |
| Know the month's total | Add up receipts by hand | Adds payments and expenses as they are entered |
| Notice a rising bill | Compare old papers | Shows the last 6 months of the same bill side by side |
| Share with family | Send photos in a group chat | Every member sees the same records |
| Work without signal | Paper works | The app works too, and syncs later |
| Answer a quick question | Scroll and search | Ask: "How much did we spend on groceries this month?" |

A household's own past is the most useful comparison. ListBud compares this month with the same household's earlier months, never with other families.

---

## Users and Roles

A household is the unit of sharing. Each person has one role in each household they belong to.

| Role | Who | Where they work | What they do in the app |
|---|---|---|---|
| **Owner** | The person who set up the household, usually whoever handles the bills | Phone, sometimes a laptop | Everything a member does, plus inviting and removing people, changing roles, setting budgets and deleting the household |
| **Member** | Spouse, partner, adult child, sibling | Phone, often outside the house | Adds and edits bills, expenses, payments and receipts; uses Ask |
| **Viewer** | A grandparent, a relative abroad who sends money, an older child | Phone or browser | Sees bills, totals and receipts. Cannot add or change anything |

### Storage modes

The app works in one of two modes, shown in Settings.

- **On this device only.** No account. Everything stays in the local store. This is the default until someone signs in.
- **Synced household.** The person is signed in and belongs to a household on Supabase. Local storage is still written first; sync runs behind it.

Moving from the first mode to the second uploads what is already on the device. Nothing is entered twice.

### Reading comfort

Some family members read small text with difficulty. Larger text (115 percent) and reduced motion are in Settings and in the welcome flow. Every screen must hold up at the larger size. No screen uses colour alone to say that a bill is late.

---

## The Bill and Expense Model

### Records

Two kinds of money leave the house: bills that repeat and expenses that do not.

| Record | Meaning | Example |
|---|---|---|
| **Bill** | A repeating obligation | Meralco, monthly, due on the 28th |
| **Bill period** | One occurrence of a bill, with its own due date and amount | Meralco for December, ₱2,450.75, due 28 December |
| **Payment** | Money paid toward one bill period | ₱2,450.75 through GCash on 26 December |
| **Expense** | One purchase that is not a bill | Groceries at Puregold, ₱1,284.50 |
| **Receipt** | A photo or file linked to a bill period, a payment or an expense | The Meralco paper bill; the GCash screenshot |

**Spending** always means payments plus expenses in a date range. An unpaid bill is not spending yet; it appears as "still to pay".

### Built-in categories

Every household starts with these. The household can hide them, rename its own copies and add more. The full contract for a category is in `architecture.md` under Category Contract.

| # | Category ID | Kind | Name (English) | Name (Filipino) | Usage unit |
|---|---|---|---|---|---|
| 1 | `electricity` | bill | Electricity | Kuryente | kWh |
| 2 | `water` | bill | Water | Tubig | m³ |
| 3 | `internet` | bill | Internet | Internet | |
| 4 | `mobile` | bill | Mobile and load | Mobile at load | |
| 5 | `rent` | bill | Rent or housing | Upa o bahay | |
| 6 | `loan` | bill | Loan or credit card | Utang o credit card | |
| 7 | `insurance` | bill | Insurance | Insurance | |
| 8 | `subscription` | bill | Subscriptions | Mga subscription | |
| 9 | `tuition` | bill | School fees | Bayarin sa eskwela | |
| 10 | `groceries` | expense | Groceries | Pamimili | |
| 11 | `cooking-gas` | expense | Cooking gas | Gasul | |
| 12 | `eating-out` | expense | Eating out | Kain sa labas | |
| 13 | `transport` | expense | Transport and fuel | Pamasahe at gasolina | |
| 14 | `health` | expense | Health and medicine | Kalusugan at gamot | |
| 15 | `home-supplies` | expense | Home supplies and repairs | Gamit at pagkukumpuni | |
| 16 | `other` | expense | Other | Iba pa | |

### Bill statuses

Every bill period carries one of four statuses. They are worked out from the due date, the amount and the payments. Nobody sets them by hand.

| Status | English label | Filipino label | Meaning | Badge |
|---|---|---|---|---|
| `paid` | Paid | Bayad na | Payments cover the full amount | `badge-green` |
| `upcoming` | Upcoming | Paparating | Due in more than 7 days | `badge-blue` |
| `due-soon` | Due soon | Malapit na | Due within 7 days, including today | `badge-cream` |
| `overdue` | Overdue | Lagpas na | The due date has passed and it is not fully paid | `badge-coral` |

A part-paid period keeps its date-based status and shows the balance, for example "₱500.00 left". A period whose amount is not known yet shows "Not set yet" and still counts down to its due date.

### What the app never claims

The app reports what the household entered. It does not say whether a price is fair, whether the family can afford something, or how to invest. Ask follows the same rule.

### Comparing with earlier months

Reports compare a month with the household's own earlier months.

- A month in progress is compared with the same day range of the month before: 1 to 25 December against 1 to 25 November.
- A bill is compared with its own last 6 periods.
- A comparison appears only when the earlier period has records. Otherwise the screen says there is nothing to compare yet.

---

## Pages

### App screens (`apps/web`, phone layout)

All screens are phone-first, portrait, 360 to 430 px wide. Screen IDs are used in `build-plan.md` and `ui-registry.md`.

| ID | Route | Screen | Who | Purpose |
|---|---|---|---|---|
| M-01 | `/welcome` | Welcome | All | What the app does, language choice, start or sign in |
| M-02 | `/sign-in` | Sign in | All | Email and password; create an account; continue on this device only |
| M-03 | `/welcome/household` | Household setup | All | Name the household, or join one with an invite code |
| M-04 | `/` | Home | All | The most urgent bill, this month's bills, spending so far, latest expenses, Ask |
| M-05 | `/bills` | Bills | All | Every bill period by due date, with status filters |
| M-06 | `/bills/new`, `/bills/$billId/edit` | Add or edit bill | Owner, Member | Name, category, amount, due date, repeat, reminders, photo |
| M-07 | `/bills/$billId` | Bill detail | All | Current period, balance, past periods, 6-month comparison, receipts |
| M-08 | `/bills/$billId/pay` | Record payment | Owner, Member | Amount, date, method, who paid, reference number, proof photo |
| M-09 | `/expenses` | Expenses | All | Expenses by day, search, category and date filters |
| M-10 | `/expenses/new`, `/expenses/$expenseId/edit` | Add or edit expense | Owner, Member | Amount first, then category, date, shop, photo |
| M-11 | `/expenses/$expenseId` | Expense detail | All | One expense with its receipts |
| M-12 | `/capture` | Capture receipt | Owner, Member | Take a photo or choose one from the phone |
| M-13 | `/capture/review` | Review receipt | Owner, Member | Rotate, retake, then attach to a bill, a payment or an expense |
| M-14 | `/receipts` | Receipts | All | Every receipt photo by month, with search and a filter for unlinked ones |
| M-15 | `/receipts/$receiptId` | Receipt viewer | All | Zoom, share, open the linked record |
| M-16 | `/reports` | Reports | All | Month total, 6-month steps, spending by category |
| M-17 | `/reports/$categoryId` | Category trend | All | One category over time, with its records |
| M-18 | `/budgets` | Budgets | All (Owner edits) | Monthly limit per category and overall |
| M-19 | `/categories` | Categories | Owner, Member | Show, hide, add and rename categories |
| M-20 | `/reminders` | Reminders | All | What will be sent and when, permission state |
| M-21 | `/ask` | Ask | All | Conversation with the assistant |
| M-22 | `/household` | Household | All (Owner edits) | Members, roles, invite code |
| M-23 | `/settings` | Settings | All | Language, text size, motion, storage mode, links to M-18 to M-25, about |
| M-24 | `/sync` | Sync | All | Waiting changes, last sync, conflicts to resolve |
| M-25 | `/export` | Export | Owner, Member | CSV of a date range, backup file |
| M-26 | `/dev/gallery` | Component gallery | Developers | Every UI component in every state; used for screenshots and visual checks |

### Wide layout (same app, 1024 px and wider)

The browser version uses the same routes and the same components. Only the shell and the arrangement change.

| ID | Route | Screen | Purpose |
|---|---|---|---|
| W-01 | all | Sidebar shell | Navy sidebar replaces the bottom tabs |
| W-02 | `/` | Dashboard | Most urgent bill and bill list on the left; spending and budgets on the right |
| W-03 | `/bills` | Bills table | Sortable table with the bill detail open beside it |
| W-04 | `/expenses` | Expenses table | Sortable table, keyboard entry, filters above |
| W-05 | `/receipts` | Receipts grid | Thumbnail grid with the viewer beside it |
| W-06 | `/reports` | Reports | Chart, category list and records on one page |
| W-07 | `/household`, `/settings` | Household and settings | Two-column settings page |

### Backend

No screens. See `architecture.md`, Backend.

---

## Navigation

### Phone

- **Bottom tab bar** with five tabs: **Home**, **Bills**, **Expenses**, **Receipts**, **Reports**. It is visible on M-04, M-05, M-09, M-14 and M-16 only.
- **Add button.** A mint pill labelled "Add" floats above the tab bar on the same five screens. It opens a sheet with three choices: Photo of a receipt, Expense, Bill. Viewers do not see it.
- **Header.** Household name on the left. On the right, an Ask button and the person's initials, which open Settings.
- **Detail and form screens** are stacks with a back button and no tab bar.
- **Back behaviour.** Android back closes an open sheet first, then goes back one screen. On a form with unsaved changes it asks before leaving.
- **Notification taps** open the bill the reminder is about.

### Wide screens

- **Left sidebar** with Home, Bills, Expenses, Receipts, Reports, then Budgets, Household and Settings. The current page has a filled slate row.
- **Top row** with the page title, the Add button and the Ask button. Ask opens a panel on the right.

---

## Core User Flows

### First launch (M-01 to M-03)

1. Welcome explains the app in one sentence and offers English or Filipino.
2. "Start on this device" goes to household setup with no account. "Sign in" goes to M-02.
3. Household setup asks for the household name and the person's name, or an invite code if they are joining one.
4. The person lands on Home. Empty sections explain what to add first.

### Add a bill (M-06)

1. The person taps Add, then Bill.
2. They pick a category. The form fills in sensible defaults: monthly, reminders on, and a list of common providers to choose from.
3. They enter the name, the amount if known, the first due date and how often it repeats.
4. They can attach a photo of the paper bill.
5. Save writes the bill, creates its periods for the next 60 days and schedules reminders. All of this works offline.

### Record a payment (M-08)

1. From Home or the bill, the person taps "Record payment".
2. The amount is prefilled with the balance, the date with today, the payer with the person using the phone.
3. They choose a method (Cash, GCash, Maya, Bank transfer, Card, Other) and can add a reference number and a proof photo.
4. Save updates the status at once. If the payment covers the balance, the badge changes to Paid and the remaining reminders for that period are removed.
5. If the period had no amount yet, the payment sets it, after a line that says so.

### Add an expense (M-10)

1. The person taps Add, then Expense. The amount field is focused and the number keypad opens.
2. They pick a category from the six they use most, or open the full list.
3. Date is today and the payer is the person using the phone. Shop, note and photo are optional.
4. Save returns to the screen they came from. The whole flow takes three taps and an amount.

### Capture a receipt (M-12, M-13)

1. "Take photo" opens the phone's camera. "Choose photo" opens the photo picker. In a browser, both use the file picker or the device camera.
2. The review screen shows the photo on a dark background. The person can rotate it or retake it.
3. The app shrinks the photo to 2,000 px on its longest side and saves it as a JPEG. This also removes the GPS position stored in the original.
4. The person attaches it: a new expense, an existing expense, a bill period or a payment. They can also save it for later; it then shows under "Not linked yet" in Receipts.
5. The photo is on the device at once. It uploads when there is a connection.

### See where the money went (M-16, M-17)

1. Reports opens on the current month: total, comparison with the same days last month, and a 6-month step chart.
2. Below it, categories are listed from largest to smallest with amounts and bars.
3. Tapping a category opens its trend and its records.

### Ask (M-21 and the Ask sheet)

1. The person taps the Ask button, or the Ask field on Home, and types a question in English, Filipino or a mix.
2. The app looks up the records on the device. The answer names the bill or the total, and shows the records it used as rows that can be opened.
3. **Questions it answers:** what is due, when a named bill is due, what is overdue, how much was spent in a period or category, how much budget is left, when something was last paid, where a receipt is.
4. **Statements it understands:** "I have an electricity bill of 2,450 due on the 28th" opens a filled-in bill form inside the chat. Nothing is saved until the person taps Save.
5. **Offline,** the common questions above are answered on the device by fixed rules. Longer or unusual questions say they need a connection and offer the closest question that works now.
6. Ask never makes up an amount, never gives investment, loan or tax advice, and never pays anything. The full specification is in `architecture.md` under Ask.

### Share the household (M-22)

1. The owner opens Household and creates an invite code. It works once and lasts 7 days.
2. The other person signs in, chooses "Join with a code" and enters it.
3. They become a Member. The owner can change the role or remove them.
4. Records download to the new phone. A removed person's phone stops syncing and its local copy is cleared at the next connection.

### Sync (M-24)

1. Every save puts the change in a waiting list on the device.
2. When the phone is online and signed in, the app sends waiting changes, then fetches what others changed.
3. If two people changed the same record, the app keeps the version that reached the server first and shows the other in Sync, with "Keep this one" and "Use mine". Nothing is thrown away silently.

---

## Data Architecture

### Main entities

| Entity | Key fields | Notes |
|---|---|---|
| `Household` | id, name, currency, createdBy | The unit of sharing |
| `Member` | householdId, userId, displayName, role (`owner`, `member`, `viewer`) | One row per person per household |
| `Bill` | id, name, provider, categoryId, defaultAmount, recurrence, reminderDays, notes | The repeating obligation |
| `BillPeriod` | id, billId, dueOn, amount, usage | One occurrence. Its ID is derived from the bill and the due date |
| `Payment` | id, billPeriodId, amount, paidOn, method, paidBy, reference | Several payments can cover one period |
| `Expense` | id, categoryId, amount, spentOn, merchant, method, paidBy, note | One purchase |
| `Receipt` | id, kind (`bill`, `payment`, `purchase`), linkedTo, capturedAt, uploadStatus, remotePath | The image itself is in the file store |
| `CustomCategory` | id, name, kind, icon, hidden | Built-in categories are code, not rows |
| `Budget` | id, categoryId or overall, month, amount | Monthly limit |
| `Reminder` | id, billPeriodId, fireAt | Device only, never synced |
| `Conversation` | id, turns | Ask history. Device only, never synced |

Full schemas with field types are in `architecture.md` and are implemented as Zod schemas in `@listbud/domain`.

### Where data lives

- **On the device, always.** Records in IndexedDB through Dexie. Receipt images as files in the app's private folder on Android, or as blobs in IndexedDB in a browser.
- **In the cloud, when signed in.** Records in Supabase PostgreSQL. Images in a private Supabase Storage bucket.
- **During early phases.** Sample data from `@listbud/mocks`. A "Reset sample data" button is in Settings while sample mode is on.

---

## Features In Scope (version 1)

- One React app that runs in the browser and as an Android APK through Capacitor
- Bills with repeat rules, periods, amounts that vary, part payments and four statuses
- Expenses with categories, shop, payer and payment method
- Receipt photos from the camera or the phone's gallery, attached to bills, payments and expenses
- Home with the most urgent bill, bills this month, spending so far and latest expenses
- Reports by month and by category, budgets, CSV export and a backup file
- Reminders before a due date as Android notifications, and inside the app everywhere
- Everything above working with no connection
- Accounts, household sharing with three roles, and automatic sync with Supabase
- Ask: offline answers to common questions, and an AI model behind an Edge Function for the rest
- English and Filipino
- A wide layout for browsers

## Features Out of Scope (version 1)

- Paying bills from inside the app, or connecting to a bank, GCash or Maya account
- Reading amounts from receipt photos automatically (planned in Phase 13)
- Income, savings goals, investments, loan calculators and tax
- Push notifications sent from a server; reminders are scheduled on the device
- iOS build (Android first; Capacitor keeps the option open)
- More than one currency. Amounts are in Philippine pesos
- Voice input for Ask
- Advertising, subscriptions or paid plans

### Sample data and demo thresholds

Until the local database exists, screens use sample data. It must stay easy to tell apart from real records.

- Sample data lives in `@listbud/mocks` only, never inside screens.
- It uses one invented family, the Reyes household. No real person's bill, account number or receipt photo is ever committed.
- Real company names such as Meralco or PLDT may appear as text in provider suggestions. Their logos never appear.
- While sample mode is on, Settings and Home show a small "Sample data" note.

---

## Analytics Events

Version 1 records events in a debug log on the device only. There is no third-party analytics. These names are fixed; do not invent new ones without adding them here and in `code-standards.md`.

| Event | When | Key properties |
|---|---|---|
| `bill_saved` | A bill is created or edited | isNew, frequency, hasPhoto |
| `payment_recorded` | A payment is saved | method, coversBalance |
| `expense_saved` | An expense is created or edited | isNew, hasPhoto, source (`form`, `receipt`, `ask`) |
| `receipt_saved` | A receipt photo is saved | source (`camera`, `gallery`), linked |
| `reminder_opened` | A notification is tapped | daysBefore |
| `ask_answered` | Ask gives an answer | brain (`local`, `remote`), intent, hasDraft |
| `sync_finished` | A sync run ends | pushed, pulled, failed, durationMs |
| `sync_conflict` | A conflict is stored | entity |
| `export_created` | A CSV or backup is made | kind |

Event properties never include names, amounts, shops, notes or the text typed into Ask.

---

## Target User

**Primary user:** Liza Reyes, 38, runs the household money for a family of five in Bulacan. She pays electricity, water, internet and rent, and does the groceries. She has a mid-range Android phone and uses Messenger and GCash every day. She will use ListBud only if adding an expense is faster than writing it down.

**Second user:** Marco Reyes, 41, Liza's husband. He pays some bills on the way home and forgets to say so. He needs to open the app, tap "Record payment" and be done.

**Viewer:** Nena Reyes, 67, Liza's mother-in-law. She helps with the water bill and wants to see whether it was paid. She needs larger text and nothing that can be changed by accident.

**Remote family:** Jun, 34, Marco's brother, works in Dubai and sends money home. He opens the browser version once a month to see what was paid and the receipts for it.

Design every screen for Liza's hurry, Marco's forgetfulness, Nena's eyes and Jun's distance. These four are invented examples; replace them after talking to real families.

---

## Success Criteria

Version 1 is successful when:

1. The APK installs on an Android 8 or newer phone and opens to Home in under 3 seconds on a mid-range device.
2. With airplane mode on, a tester can add a bill, record a payment, add an expense and attach a receipt photo, close the app, reopen it and find everything there.
3. When the connection returns, those records and photos appear on a second device in the same household without anyone pressing a button.
4. Adding an expense takes under 15 seconds from the Home screen.
5. Reminders arrive on a physical Android phone 3 days before, 1 day before and on the due date, and stop once the bill is paid.
6. Two people editing the same bill offline never lose either version.
7. Ask answers the ten questions listed in `build-plan.md` item 40 correctly with no connection, and never shows an amount that is not in the records.
8. A person who is not in the household cannot read any of its records or images, proved by automated tests.
9. Every screen M-01 to M-26 exists in English and Filipino and matches `DESIGN.md`, `ui-tokens.md` and `ui-rules.md`.
10. The component gallery renders every component in every state, and the Impeccable detector reports no unexplained findings.
