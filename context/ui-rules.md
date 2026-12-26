# UI Rules

Rules for building every ListBud screen. `DESIGN.md` (the CircleCI analysis) is the visual reference and explains the look; `ui-tokens.md` gives the exact tokens and class recipes; this file says how to put them together so every screen feels like one product. Check `ui-registry.md` before building any component.

---

## Using DESIGN.md

`DESIGN.md` describes a marketing website. ListBud is a working app. Take the system and leave the marketing.

| Take | How it appears in ListBud |
|---|---|
| Cool canvas, white 16 px cards, no card shadows | Every screen |
| Navy and slate panels | The most urgent bill, the sidebar, the Ask field, photo screens, toasts |
| One mint pill per screen | The screen's main action |
| Slate pill beside it | The second action |
| Inter at weight 400 for large headings | Screen and section titles |
| Space Grotesk for figures and the wordmark | The one large amount, and the month name at the foot of Home and Reports |
| Pixel blocks joined into steps | The step chart of monthly spending |
| Blue glow in the corner of the hero card | The most urgent bill on Home, once |
| Four badge colours | The four bill statuses |

Leave behind: CircleCI's name, logo, slogans, product illustrations and command-line snippets. ListBud must not look like a CircleCI product. It shares a palette and a way of using space.

### Working with Impeccable

Impeccable is a design skill for coding agents. It stops screens from drifting into the generic look that AI tools produce. Use it on every UI item when it is installed (see `AGENTS.md` for setup).

1. Before the first UI edit of a session, load Impeccable's context for the file you will change. It reads `PRODUCT.md` and `DESIGN.md` from the root.
2. ListBud screens are in its **Operate** mode: someone is in the middle of a task. Clear and familiar beats striking.
3. Read its craft floor before editing. After building, look at the screen at 360, 390 and 430 px.
4. Run `npx impeccable detect http://localhost:5173` against the running app and fix what it reports.
5. Use `/impeccable polish` on a finished screen, `/impeccable harden` for errors and long text, and `/impeccable clarify` for copy.
6. `DESIGN.md` and this file win over Impeccable's general taste. The project has settled its fonts, palette and direction, so do not let the skill start a new visual world.

The detector lists Inter and Space Grotesk as overused fonts. `DESIGN.md` chose them, so the project records that once:

```bash
npx impeccable ignores add-value overused-font Inter --reason "Chosen in DESIGN.md"
npx impeccable ignores add-value overused-font "Space Grotesk" --reason "Chosen in DESIGN.md"
```

If Impeccable is not installed, follow the Do Nots at the end of this file. They cover the same ground.

---

## Fonts

Fonts are self-hosted because the app works offline. They are imported once in `@listbud/ui/styles` (see `ui-tokens.md`). Never import fonts in the app, and never load them from a CDN.

| Family | Weights | Class | Use |
|---|---|---|---|
| Inter | 400, 500, 600, 700 | `font-sans` (default) | Nearly everything |
| Space Grotesk | 500, 700 | `font-display` | One large amount per screen; the month wordmark |
| Space Mono | 400 | `font-mono` | Reference numbers, invite codes, sync IDs |

- Large Inter headings use weight 400. Never make them bold.
- Weight 500 marks names, amounts, labels and buttons. 600 is for the current tab and compact titles. 700 is for badges and column headings.
- Amounts, dates and counts always use the `tabular` class so digits line up.
- Space Mono is for values someone may need to read out or copy. It is not a style.

---

## Shells and Layout

Every screen uses exactly one shell from `apps/web/src/layout`. Never build page chrome inside a screen.

### AppShell (Home, Bills, Expenses, Receipts, Reports on a phone)

- Background `bg-canvas`, full height, content scrolls.
- Header, 56 px plus the safe area. On Home it shows the household name; on the others, the screen title. On the right: the Ask button and the person's initials.
- Content: one column, 16 px side padding, 32 px between sections, 12 px between a heading and its list.
- Bottom: tab bar (64 px plus safe area). The Add button floats 16 px above it on the right.
- Bottom content padding is 160 px so the last row is never hidden behind the Add button.
- On a tablet below 1024 px, content stops at 480 px and sits in the centre.

### SidebarShell (every signed-in screen from 1024 px)

- Navy sidebar, 248 px. The current page is a filled `slate` row. No bar on the side of the row.
- Top row: page title in `text-heading-xl`, then Ask (slate) and Add (mint) on the right.
- Content up to 1312 px with 64 px gutters.
- A side panel, 400 px, holds record details and Ask. It pushes the content; it does not cover it.

### StackShell (detail, form and settings screens)

- Compact top bar, 56 px: back button, title in `text-body-strong`, one optional action on the right.
- Forms put their main action in a sticky action band at the bottom: white, hairline top edge, full-width mint pill.
- No tab bar and no Add button.

### PhotoShell (review receipt, receipt viewer)

- Navy background, so paper receipts stand out.
- The photo takes all the space above the controls. Nothing covers it.
- Controls sit in one row below the photo, 48 px each, with labels underneath.
- Light status bar icons.

### PlainShell (welcome, sign-in, household setup)

- Canvas background, left-aligned content, 16 px side padding, no navigation.
- The main action is at the bottom, within reach of a thumb.

---

## Navigation

### Tab bar

| Tab | Icon | English | Filipino |
|---|---|---|---|
| Home | `house` | Home | Home |
| Bills | `list-checks` | Bills | Bills |
| Expenses | `wallet` | Expenses | Gastos |
| Receipts | `receipt-text` | Receipts | Resibo |
| Reports | `trending-up` | Reports | Ulat |

- The current tab has its icon in a navy pill and a weight 600 label. The others are `text-mute`.
- Bills shows a count when something is overdue. The count is in `badge-coral` and is read out as "2 overdue".
- Tapping the current tab scrolls to the top.
- Each tab remembers its scroll position and filters.

### Add button

- Mint pill with a plus icon and the word "Add". Never an icon alone.
- It opens a sheet with three rows: Photo of a receipt, Expense, Bill. Expense is in the middle because it is used most and is easiest to reach.
- On Bills it opens the bill form directly. On Expenses it opens the expense form directly. A long press opens the sheet.
- It hides while the keyboard is open. Viewers never see it.

### Back and close

- Stack screens: back arrow at the top left.
- Sheets: swipe down, tap outside or Android back. No close icon inside a sheet that can be swiped, except Ask at full height.
- Dialogs: always a button that cancels.
- A form with unsaved changes asks "Leave without saving?" with "Keep editing" and "Leave".

---

## Cards

A card groups things that belong together. It is not decoration for a paragraph.

```
background: bg-surface
radius:     rounded-lg (16 px)
padding:    p-4 on a phone, p-6 on wide screens
border:     none
shadow:     none
```

- Lists are one card with rows, not one card per row.
- Never put a card inside a card. Use a divider or space.
- Do not build a grid of equal cards with an icon, a heading and a line of text. It is the most common sign of a generated screen, and it hides which item matters.
- The navy card appears once in the app: the most urgent bill on Home.
- A section with one sentence and a chart needs a card for the chart only.

---

## Typography Hierarchy

Five levels on a phone. Use them consistently; do not invent sizes in between.

| Level | Classes | Example |
|---|---|---|
| Large amount | `font-display text-stat-phone tabular` | "₱2,450.75" |
| Section title | `text-heading-md text-ink` | "Bills this month" |
| Row title | `text-body font-medium text-ink` | "Meralco" |
| Body | `text-body text-ink-muted` | "₱1,250 less than this time in November." |
| Small | `text-caption text-mute` | "Due Dec 28" |

- One large amount per screen. If two amounts look equally important, the screen has not decided what it is for.
- A section title can carry the fact itself: "₱18,420 spent so far in December" instead of a small label above a big number.
- No small label above a heading. If the words matter, put them in the heading.

---

## Buttons

- **One mint button per screen.** On the five tab screens it is Add. On a form it is Save. On Home, the "Record payment" button inside the navy card is slate, so Add stays the only mint one.
- Labels say what happens: "Save expense", "Record payment", "Send invite". The toast afterwards uses the same words: "Expense saved".
- An arrow follows the label only when the button opens another screen.
- Minimum height 48 px. A long Filipino label wraps to two lines; it is never cut.
- While saving, the label stays and a small loader replaces the icon. Saving to the device takes a moment, so show the loader only after 300 ms.
- Delete buttons are outlined in `danger`. After deleting, a toast offers Undo for 5 seconds. A dialog is used only when undo is not possible, such as removing a person or deleting the household.
- A disabled button has a line next to it saying what is missing.

---

## Forms and Inputs

- Labels above inputs. Never a placeholder in place of a label.
- Inputs: white, 1 px `slate-edge` border, 8 px radius, 48 px high.
- Errors appear when the person leaves a field and when they save. They say what to do: "Enter an amount above zero", not "Invalid input".
- Optional fields sit under "More details", closed by default. The form remembers whether it was open.
- The first field gets focus when a form opens, so the keyboard is ready.
- Date fields use the phone's own date picker. "Today" and "Yesterday" are chips next to it.
- Category is a grid of chips: the six most used first, then "All categories".
- Payment method is a row of chips: Cash, GCash, Maya, Bank transfer, Card, Other. The last one used is selected.
- Repeat is a single choice: Every month, Every week, Every 3 months, Every year, Just once. Below it, one line says what it means: "Next: Jan 28, Feb 28, Mar 28".

---

## Lists

- One white card, rows divided by a hairline.
- A row is at least 64 px high: icon tile or thumbnail, title, small text, then amount and badge on the right.
- The whole row is the touch target. No chevron, except in Settings.
- Long names wrap to two lines. Amounts never wrap and never shrink.
- Expenses and receipts are grouped by day: "Today", "Yesterday", "Mon, Dec 21". Each day heading shows that day's total on the right.
- Bills are ordered: overdue (oldest first), then by due date, then paid.
- Filters are chips in one row that scrolls sideways.
- Lists longer than 100 rows load more while scrolling.

---

## Bill Status Rules

- Always show a status with `StatusBadge`: icon, word and colour together. Never colour a row or an amount to show a status.
- Use only the four words in `project-overview.md`. Never "late", "delinquent", "failed to pay" or similar. A family may have a reason.
- One badge per row.
- Say the date in words next to the badge: "Due Dec 28", "Was due Dec 20", "Paid Dec 1".
- A part-paid bill shows the balance: "₱500.00 left".
- A bill with no amount shows "Not set yet" where the amount would be.
- An overdue bill always takes the navy card on Home, before any bill that is only due soon. When several are overdue, the oldest is shown, with a line such as "and 1 more overdue".

---

## Quick Entry Rules

Adding an expense is the most frequent task in the app. Every extra tap costs a record that never gets entered.

- The amount comes first, large, with the number keypad already open.
- Amount, category and Save are visible without scrolling at 360 by 640 px with the keyboard open.
- Everything else has a sensible default: today, the person using the phone, the last payment method.
- After saving, the person returns to where they were. The toast offers "Add another".
- Leaving by accident does not lose typed values. The draft is still there when the form opens again on the same day.

---

## Amount and Date Rules

- Amounts show the peso sign, commas and two decimals: ₱2,450.75. Chart labels may shorten to "18.4k".
- The amount field accepts digits, commas and one point. It formats when the person leaves the field, not while they type.
- Totals and row amounts are aligned to the right with `tabular` digits.
- Differences are written in words: "₱1,250 less than this time in November". Do not use green or red arrows. Spending less is not always good, and spending more is not always bad.
- Nearby dates use words: today, tomorrow, Monday, in 3 days, 5 days overdue. From 7 days on, use the date: Jan 5. Add the year when it is not this year.

---

## Photo Surface Rules

Applies to M-13 and M-15.

- The photo is the brightest thing on the screen.
- Pinch and double tap zoom. The same action exists as a button.
- Rotate turns 90 degrees at a time.
- The main action, "Use photo", is a mint pill with the brighter edge (`hl-button-primary-on-dark`).
- If the photo is very small or very dark, a line says so and suggests a retake. It never blocks saving. A poor photo of a receipt is better than none.
- Thumbnails show the top of the receipt, where the shop name usually is.

---

## Ask UI Rules

- Ask is a tool, not a person. No avatar, no name, no greeting, no "thinking" face. Do not use a sparkle icon; the icon is `message-square-text`.
- The Ask field on Home shows one example question. It changes with the household's data: with an overdue bill, "What's overdue?".
- The person's question is a slate bubble on the right. The answer is plain text on the left, with no bubble.
- The answer comes first, in one to three sentences. The records it used follow as normal list rows that open.
- A draft is the same form as M-06 or M-10, filled in, inside the conversation. Buttons: "Save bill" and "Discard". Fields Ask could not fill are empty and marked "Add this".
- While waiting for the server, show "Looking through your records" with a small loader. After 8 seconds, add "Still working" and a Cancel button.
- Offline and not understood: "I need a connection for that one. These work now:" and three example chips.
- At most three suggestions, and only questions Ask can answer.
- A line at the bottom of M-21 says what leaves the phone, with a link to the setting.

---

## Badges and Chips

- Badges give information and are not tappable. Chips are controls.
- Status badges: 24 px high, 12 px bold text, icon, thin border.
- Decorative labels such as "Sample data" use the 10 px `badge` size and `badge-blue`.
- Never use two badge colours on one card, apart from lists where each row has its own status.
- A selected chip is navy with white text and a check icon.

---

## Empty, Loading and Error States

Every list, chart and data card has all three designed.

- **Empty.** Text on the canvas, left-aligned, no picture. One sentence that says what will appear here, and one action. "Bills you add will show here, soonest first." with "Add a bill". A search with no result repeats the search and offers to clear it.
- **Loading.** Shapes in the size of the real rows. Data comes from the device, so loading is short; show the shapes only after 200 ms. No spinner in the middle of a screen.
- **Error.** What happened and what to do, in place of the content: "The photo couldn't be saved. The phone may be out of space." with "Try again". Never a code or an English error message from a library.
- **Offline.** Not an error. A small "Offline" in the header. Everything except sync, invites and long Ask questions works, so nothing is disabled without a reason next to it.
- **Permission refused.** Say what will not work and what still does: "Reminders are off. Bills still show here by due date." with "Open settings".

---

## Copy and Language

- English is the default. Filipino is complete, not partial. Every string goes through `@listbud/i18n`.
- Short, plain sentences. Talk about what the person has: "your bills", not "bill entities".
- The same thing has the same name everywhere: bill, payment, expense, receipt, household. Never "transaction", "entry" or "document" on a screen.
- Sentence case everywhere, including buttons and titles.
- No exclamation marks, no "Oops", no blame.
- Do not praise or scold spending. State the amount.
- Numbers are digits. Units are shown: 214 kWh, 18 m³.

---

## Icons and Imagery

- Icons come from `lucide-react`, stroke 1.75, 20 px in rows and 24 px in the header. The approved list is in `ui-registry.md`.
- An icon sits beside text or has an accessible name. Never use an emoji as an icon.
- Category icons sit in a canvas-coloured tile in `ink-muted`. They do not have their own colours.
- The only photos in the app are the family's own receipts. No stock photos, no 3D objects, no illustrated people, no coins or piggy banks.
- Never use a company's logo, even for a well-known provider. Its name in text is enough.

---

## Motion and Haptics

- Motion shows that something changed. 120 to 300 ms, `ease-out-soft`, constants from `packages/ui/src/lib/motion.ts`.
- No animation when a screen loads. No staggered lists, no parallax, no bounce.
- Sheets rise from the bottom. The side panel slides from the right. Screens change without a slide.
- One authored moment: when a payment covers a bill, the badge changes to Paid, the row moves down, and the month total counts to its new value.
- One light haptic tick when something is saved. Nothing else vibrates.
- With reduced motion, changes are instant.

---

## Charts

- Use the wrappers in `@listbud/ui`: `StepChart`, `TrendChart`, `CategoryBars`, `BudgetBar`. Never raw Recharts in a screen.
- **Step chart:** six months as joined columns with no gaps, square joints and 8 px outer corners. Earlier months are navy, the current month is blue. The month and the amount are written under every column.
- The value axis starts at zero.
- **Category bars:** one navy bar per category, longest first, with the amount and the share as text. No pie or donut charts.
- **Trend line:** the current line is solid blue; the comparison is dashed. Lines are labelled at the end, so no legend is needed.
- Every chart has the same numbers available as text: under the columns, in the list, or in a table for screen readers.
- Tapping a column opens that month.

---

## Accessibility

- Text contrast is at least 4.5 to 1. The pairs that pass are listed in `ui-tokens.md`.
- Touch targets are at least 48 by 48 px, with 8 px between them.
- Every control has a role and a name in the current language. A row is read as one sentence: "Meralco, 2,450 pesos and 75 centavos, due December 28, due soon".
- Colour is never the only signal.
- The focus outline is always visible with a keyboard. Every task in the wide layout can be done without a mouse.
- New answers in Ask and toasts are announced politely. Errors are linked to their field.
- Layouts hold at 115 percent text and at 200 percent browser zoom.
- Nothing disappears on a timer without another way to do it. Undo in a toast also exists in the record's menu.

---

## Screen Specifications

Top-to-bottom composition of every screen. Use these components (names from `ui-registry.md`) in this order. Copy is in English; Filipino lives in i18n.

### M-01 Welcome (PlainShell)

1. Logo, 32 px high, left.
2. `text-heading-lg`: "Know what's due, what's paid and where the money went."
3. `text-body-lg`: "ListBud keeps your family's bills, expenses and receipts on your phone, even without a signal."
4. A real `BillRow` list with three sample bills in different statuses, not tappable, labelled "Sample data".
5. SegmentedControl: English, Filipino. Below it, Larger text and Reduce motion, the same as in Settings.
6. Main button "Start on this device", text button "Sign in".

### M-02 Sign in (PlainShell)

1. Title "Sign in" or "Create an account".
2. Email and password fields, with a show-password button.
3. Main button. Text link to the other form. Text link "Forgot password".
4. "Continue without an account" and one line: "Your records stay on this device."
5. Offline: the form is replaced by "You need a connection to sign in" and the button above.
6. A new account and a forgotten password ask for the 6 numbers from an email.
7. When this device has records that the account does not know: what happens to them, as large rows. A dialog asks again before records move or leave.

### M-03 Household setup (PlainShell)

1. Title "Set up your household".
2. Two choices as large rows: "Create a household", "Join with a code".
3. Create: household name, your name.
4. Join: code field in Space Mono, your name. Needs sign-in and a connection, and says so.

### M-04 Home (AppShell)

1. Header with the household name.
2. `NextDueCard`: "Converge is 5 days overdue", the amount in Space Grotesk, the due date, slate button "Record payment". With nothing due in 30 days: "Nothing due until Jan 5".
3. Section "Bills this month": up to 4 `BillRow`s, then "See all bills".
4. Section titled with the fact: "₱18,420 spent so far in December". One comparison line. `StepChart` in a card.
5. `BudgetBar` rows, only for budgets that are at 80 percent or more.
6. Section "Latest expenses": 3 `ExpenseRow`s, then "See all expenses".
7. `AskField`.
8. `MonthWordmark`: the first three letters of the month, lowercase.

### M-05 Bills (AppShell)

1. Title "Bills".
2. One line: "₱4,950.75 still to pay in December".
3. Chips: All, Overdue, Due soon, Paid.
4. `BillRow` list in one card, grouped by month.
5. Add opens the bill form.

### M-06 Add or edit bill (StackShell)

1. Title "Add a bill" or the bill's name.
2. Category chips.
3. Name, with provider suggestions for the category.
4. Amount, with "The amount changes every time" switch.
5. First due date. Repeat, with the line that lists the next three dates.
6. Reminders: chips for 3 days before, 1 day before, on the day.
7. "More details": account label, notes, photo.
8. Action band: "Save bill".

### M-07 Bill detail (StackShell)

1. Top bar with the bill's name and a menu: edit, end this bill, delete.
2. Amount in Space Grotesk, `StatusBadge`, due date in words.
3. If part-paid: "₱1,950.75 paid, ₱500.00 left".
4. Section "Last 6 bills": `TrendChart` with amounts, and usage when it was entered.
5. Section "Receipts": thumbnails and "Add a photo".
6. Section "Payments": rows with date, method and payer.
7. Section "Earlier bills".
8. Action band: "Record payment", unless paid or the person is a viewer.

### M-08 Record payment (StackShell)

1. Title "Record payment", bill name and due date below.
2. Amount, filled with the balance.
3. Date paid: Today, Yesterday, date picker.
4. Method chips.
5. "More details": paid by, reference number, note.
6. Proof photo.
7. Action band: "Save payment".

### M-09 Expenses (AppShell)

1. Title "Expenses".
2. `SearchField`.
3. Chips: This month, Last month, Choose dates, Category.
4. Day groups with totals and `ExpenseRow`s.

### M-10 Add or edit expense (StackShell)

1. Amount, large, focused.
2. Category chips.
3. Date chips.
4. Shop.
5. "More details": method, paid by, note.
6. Photo.
7. Action band: "Save expense".

### M-11 Expense detail (StackShell)

1. Amount in Space Grotesk, shop, category, date.
2. Receipt photo at full width, if there is one.
3. `DetailRow`s: method, paid by, note, added by.
4. Menu: edit, delete.

### M-12 Capture receipt (sheet on a phone, dialog on wide screens)

1. Two rows: "Take photo", "Choose photo".
2. On wide screens, also a drop area for files and "PDF".

### M-13 Review receipt (PhotoShell)

1. Close button.
2. Photo.
3. Controls: Rotate, Retake.
4. "Use photo".
5. Next step in a sheet: New expense, A bill, A payment, Save for later. The most likely one is first: if the person came from a bill, this step is skipped.

### M-14 Receipts (AppShell)

1. Title "Receipts".
2. `SearchField` and chips: All, Not linked yet, Bills, Payments, Purchases.
3. Month groups with `ReceiptTile`s, three across. Each tile shows the photo, the name and the amount of the linked record.

### M-15 Receipt viewer (PhotoShell)

1. Back, menu (delete).
2. Photo with zoom.
3. The linked record as a row, or "Link to a record".
4. Controls: Rotate view, Share.

### M-16 Reports (AppShell)

1. Title "Reports" and `MonthPicker`.
2. The fact as a heading, then the comparison line.
3. `StepChart`.
4. "By category": `CategoryBars`.
5. "Budgets": `BudgetBar`s, or one line that offers to set one.
6. `MonthWordmark`.

### M-17 Category trend (StackShell)

1. Category name, month total.
2. `TrendChart`, 6 or 12 months.
3. For electricity and water: usage and cost per unit, when entered.
4. Records in this category for the chosen month.

### M-18 Budgets (StackShell)

1. Month.
2. Overall `BudgetBar`.
3. Category `BudgetBar`s, tap to edit the amount in place.
4. "Add a budget", owner only.

### M-19 Categories (StackShell)

1. Two sections: Bills, Expenses.
2. Rows with an icon, a name and a switch to show or hide.
3. "Add a category": name, kind, icon.

### M-20 Reminders (StackShell)

1. Permission state, if notifications are off.
2. Coming reminders by day.
3. Settings: time of day, default days before, hide amounts on the lock screen.

### M-21 Ask (StackShell)

1. Conversation.
2. Suggestions, at most three.
3. Field and Send button, fixed above the keyboard.
4. One line about privacy with a link.

### M-22 Household (StackShell)

1. Household name.
2. Members with role.
3. Owner: "Invite someone" shows the code in Space Mono, large, with Copy and Share.
4. Danger section: leave, delete household.

### M-23 Settings (StackShell)

Grouped lists: Language, Larger text, Reduce motion; Reminders, Budgets, Categories; Household, Sync, Upload photos on Wi-Fi only; Export; Ask on this device only; Privacy, About, Sample data tools (development only); Sign out.

### M-24 Sync (StackShell)

1. State in words: "Everything is saved to your household" or "3 changes waiting".
2. Last sync time and "Sync now".
3. Conflicts: each shows both versions side by side with "Keep this one" and "Use mine".
4. Problems with a reason and "Try again".

### M-25 Export (StackShell)

1. Date range.
2. "Spreadsheet (CSV)" and "Backup file".
3. Main button "Export".
4. "Restore a backup" as a text link.

### W-02 Dashboard (SidebarShell)

1. Two columns, 7 of 12 and 5 of 12.
2. Left: `NextDueCard`, "Bills this month" as a table.
3. Right: spending with `StepChart`, budgets, latest expenses.
4. `MonthWordmark` across the full width, with the whole month name.

### W-03 Bills table (SidebarShell)

1. Chips and search above.
2. `DataTable`: name, category, due date, amount, balance, status. Sortable headings.
3. A selected row opens the bill in the side panel.

### W-04 Expenses table (SidebarShell)

1. Entry row at the top of the table: date, shop, category, amount, Enter to save.
2. `DataTable` with a total for the current filter.

### W-05 Receipts grid (SidebarShell)

1. `ReceiptTile` grid, five or more across.
2. Side panel with the photo and its record.

### W-06 Reports (SidebarShell)

1. `StepChart` with 12 months.
2. `CategoryBars` beside the records of the selected category.

### W-07 Household and settings (SidebarShell)

1. Section list on the left, the selected section on the right.

---

## Tailwind v4 Note

This project uses Tailwind CSS v4. Tokens are defined with `@theme` in `packages/ui/src/styles/tokens.css`. There is no `tailwind.config.ts`. The default colour palette is removed. A custom class such as `hl-card` cannot be used inside `@apply`; list the selectors together instead. Never define tokens anywhere else.

---

## Filipino Copy

- Write the way families talk about money. Keep words people already use in English: bill, receipt, internet, budget, GCash, due date.
- Use natural Filipino for actions: "Magdagdag", "I-save", "Itala ang bayad", "Burahin".
- Address the person with "mo" and "ka" in the app. Keep it friendly and short.
- Statuses: Bayad na, Paparating, Malapit na, Lagpas na.
- Filipino text is often longer than English. Check every screen in both languages at 360 px.
- A native speaker on the team reviews every string. New strings go on the review list in `progress-tracker.md`.

## Do Nots

- Never use default Tailwind colour classes or hex values; use tokens only.
- Never add a shadow or a gradient to a card. The navy card on Home is the only surface with a glow.
- Never put more than one mint button on a screen.
- Never use `accent-blue` on a button, a link or a navy surface.
- Never put a coloured bar down one side of a card or a row.
- Never put a small uppercase label above a heading.
- Never build a page from a grid of equal icon cards, or lead with a row of big numbers with small labels.
- Never put a card inside a card.
- Never use purple gradients, glass blur, glowing edges, gradient text or a sparkle icon.
- Never use emoji as icons.
- Never use a donut, a gauge or a progress ring.
- Never show an amount without `tabular`, or a status without its word.
- Never colour an amount green or red to judge it.
- Never block a screen because the phone is offline.
- Never use a dialog for something that can be undone.
- Never use placeholder-only form labels.
- Never show raw error messages.
- Never hard-code strings; every string goes through i18n.
- Never build page chrome inside a screen; use a shell.
- Never use CircleCI's or a provider's logo.
