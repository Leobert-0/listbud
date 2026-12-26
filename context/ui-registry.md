# UI Registry

Living document. Updated after every component is built. Read this before building any component: if a similar component exists, use it or extend it with a variant; match its exact classes. Never create a second component that does the same job.

The **Planned Components** section lists every component the build plan needs, with its file path, variants and required states, so agents build toward one known set instead of inventing names. When a component is built, move its entry to **Built Components**, set the status, and paste its final class strings.

---

## How to Use

Before building any component:

1. Search this file for the job the component does (not only the name).
2. If it exists in Built Components, import it from `@listbud/ui` and use its variants.
3. If it is in Planned Components, build it at the listed path with the listed variants and states, following `ui-rules.md` and `ui-tokens.md`.
4. If it is in neither, check that no existing component can take a new variant. Only then add a new Planned entry here first, then build it.

After building any component:

1. Move the entry to Built Components with status `built`.
2. Fill in the exact class strings for the root and each variant.
3. List the states you verified in the component gallery (`/dev/gallery`).
4. Add the gallery section name.
5. Note any deviation from `DESIGN.md` and record the reason in `progress-tracker.md`.

### Entry format

```
### ComponentName
- Path: packages/ui/src/components/component-name/ComponentName.tsx
- Status: planned | built | needs-review
- Variants: ...
- States: default, pressed, focus, disabled, loading, ...
- Props: key props and types
- Classes (built only): root and per-variant class strings
- Gallery: section name
- Used by: screen IDs
- Notes: ...
```

### Where components live

| Kind | Path | Rule |
|---|---|---|
| shadcn primitives | `packages/ui/src/primitives/` | Generated, then restyled to ListBud tokens. Screens do not import them when a ListBud wrapper exists. |
| ListBud components | `packages/ui/src/components/<kebab-name>/<PascalName>.tsx` | One component per file, named export |
| Charts | `packages/ui/src/components/charts/` | The only place that imports Recharts |
| Shells and layout | `apps/web/src/layout/` | App-only |
| Screen parts | `apps/web/src/screens/<area>/` | Used by one screen area only |
| Logo | `packages/ui/src/brand/` | |

---

## Built Components

### Primitives (`packages/ui/src/primitives/`, item 08)

Status `built`, each with its own section in `/dev/gallery`. The full class strings are in the files; the recipes are in `ui-tokens.md`. All of them are exported from `@listbud/ui`.

| Component | File | Variants and states | Notes |
|---|---|---|---|
| Button | button.tsx | `primary`, `primary-on-dark`, `slate`, `slate-on-dark`, `danger`, `link`, `icon`, `icon-on-dark`; size `default`, `sm`; hover, pressed, focus, disabled, loading | `variant` is required. Icon buttons need an `aria-label`. `icon` is replaced by the loader after 300 ms. `asChild` for router links |
| Dialog | dialog.tsx | `tone`: `default`, `danger` | `DialogTitle` and a cancel button always. A danger dialog ignores taps outside and opens with no button focused |
| Drawer | drawer.tsx | `height`: `content` (up to three quarters of the screen), `full` | `DrawerTitle` always. Rows go in `DrawerBody`, which scrolls. Drag, tap outside or Escape closes it. `DrawerBody` scrolls to a button that gets the focus |
| Input | input.tsx | Default, focus, error (`aria-invalid`), disabled, `icon` | `fieldClasses` is shared with Textarea and Select |
| Textarea | textarea.tsx | Default, focus, error, disabled | Grows with its text |
| Label | label.tsx | Default, `optional` (pass the translated word) | |
| Checkbox | checkbox.tsx | Off, on, error, disabled | 24 px box, 48 px target. For forms that are saved |
| Switch | switch.tsx | Off, on, disabled | 48 px target. Changes at once |
| Select | select.tsx | Default, focus, error, disabled | Wide screens only; phones use `OptionSheet` |
| Menu | dropdown-menu.tsx | Item `tone`: `default`, `danger`; disabled | Exports are named `DropdownMenu…` |
| Tooltip | tooltip.tsx | `side` | Wide screens only; never the only source of a fact |
| Skeleton | skeleton.tsx | `shape`: `line`, `row`, `tile`, `chart` | Hidden from screen readers; the list around it has `aria-busy` |
| Toaster | sonner.tsx | Default, with action, `toast.success`, `toast.error` | One per app. `label` is translated. `bottom` keeps it clear of the tab bar. 5 seconds |

---

## Planned Components

Every entry below has status `planned`.

### Content components and forms (`packages/ui/src/components/`, item 10)

Status `built`, in the gallery sections Money and dates, Badges, List, Category tile, Choices, Empty and error, Data table, and Forms. The folder is the name in kebab case; `ListCard` and `ListRow` share `list/`. The classes follow the recipes in `ui-tokens.md`.

| Component | Props | Notes |
|---|---|---|
| Card | `as`, `className` | Cannot be tapped. A group that can is a ListRow |
| ListCard / ListRow | `label`; `leading`, `title`, `subtitle`, `trailing`, `onPress`, `disabled` | One card per list. The whole row is the target. `trailing` goes below when it does not fit beside the longest word |
| SectionHeading | `title`, `action` | A real `h2`, with no label above it |
| StatusBadge | `status` | The only way to show a bill status. Wrap it in `Swap` where it can change |
| LabelBadge | text | 10 px, for "Sample data" |
| Money | `amount`, `size`: `row`, `body`, `stat`; `short` | The only component that prints an amount. `stat` counts to a new value |
| DateText | `date`, `today`, `style`: `relative`, `short`, `long` | Words up to 6 days ahead. For late bills use `common:day.overdue` |
| DetailRow | `label` | Inside a `<dl>` |
| CategoryTile | `category`, `size`: 40, 48 | Takes a category, not an icon name |
| ChipGroup | `label`, `options`, `value`, `onChange`, `multiple`, `layout`: `wrap`, `scroll`, `describedBy` | Real radio buttons or checkboxes. `ChoiceChip` is inside it |
| ChipButton | `chosen` | A chip that opens a sheet with more choices. At the end of a ChipGroup |
| SegmentedControl | `label`, `options`, `value`, `onChange` | Two or three options |
| SearchField | `label`, `value`, `onChange` | With a clear button |
| GroupedList / ListGroup | none; `title`, `total` | One card for a list in parts, such as bills by month. Each part has a real h2 |
| ShowMore | `onShow` | Below a list of more than 100 rows. Shows the next part by itself while scrolling, and is a real button for the keyboard and a screen reader. The app counts the rows with `useListParts` |
| EmptyState | `message`, `action` | No picture |
| ErrorNote | `message`, `onRetry` | Takes the place of the content |
| OptionSheet | `label`, `placeholder`, `options`, `value`, `onChange` | In place of a dropdown on phones |
| InitialsAvatar | `name` | 36 px |
| DataTable | `label`, `columns`, `rows`, `rowId`, `selectedId`, `onSelect`, `initialSort` | Wide screens: W-02, W-03, W-04. Arrow keys and Enter. A column can have a `total`. `rowsShown` for a long list, `startId` for the row the keyboard starts from, `entry` for a `tr` with fields |
| Field | `label`, `optional`, `helper`, `error` | The child is a function that gets the `id` and `aria-` props |
| AmountField | `label`, `value`, `onChange`, `error`, `autoFocus`, `inRow` for a row of a table | Centavos or null. Tidies its text on blur. Focus is a 2 px line under it |
| DateField | `label`, `value`, `today`, `onChange`, `quickDays`, `min`, `max`, `error`, `inRow` for a row of a table | `quickDays={false}` for a first due date. `value` may be null |
| CategoryPicker | `label`, `categories`, `value`, `onChange`, `error` | Pass the most used first. The chosen one is always a chip |
| MethodPicker | `label`, `value`, `onChange` | |
| RepeatPicker | `label`, `value`, `onChange`, `nextDates` | The form gets the dates from `dueDatesUntil()` |
| ReminderPicker | `label`, `value`, `onChange` | Days before: 3, 1, 0 |
| PhotoField | `label`, `hideLabel`, `count`, `max`, `onAdd` (left out: only to look at), `PhotoThumb`s as children | `max` is `MAX_RECEIPTS_PER_RECORD` |
| PhotoThumb | `number`, `url` (undefined: loading, null: not on this device), `isPdf`, `onOpen`, `onRemove` (optional). A `<li>` | In a form use `FormPhotos`, which has it all |
| FullScreenContent | `title` (read aloud only). Inside `Dialog`: a whole screen on top of another | For a photo over a form |
| FileDrop | `label`, `action`, `accept`, `onFile` | Wide screens only. The whole area is the label of a file input, so the keyboard works too |
| MoreDetails | `open`, `onOpenChange` | The form keeps `open` in preferences |

`@listbud/ui` may not import code from `domain`, so the app passes `formatPesos()` and the date helpers in with `DomainHelpersProvider`. Inside the package, read them with `useDomainHelpers()`. The behaviour of these components is tested in `apps/web/src/test/components.test.tsx`, where the real helpers and texts are available.

### Records and forms (from item 14)

Status `built`.

| Component | Path | Notes |
|---|---|---|
| BillRow | `packages/ui/src/components/bill-row/BillRow.tsx` | `name`, `category`, `dueOn`, `today`, `amount` (null: "Not set yet"), `paid`, `status`, `onPress`. A part-paid bill shows what is left; an overdue one shows the days |
| ExpenseRow | `packages/ui/src/components/expense-row/ExpenseRow.tsx` | `merchant` (the category is the title when it is empty), `category` with its name, `date` (left out in a list by day), `amount`, `onPress`. The thumbnail comes with the receipt screens |
| NextDueCard | `packages/ui/src/components/next-due-card/NextDueCard.tsx` | `kind`: `bill`, `later` (nothing in 30 days), `none` (`hasBills`). Leave `onPay` and `onAdd` out for a viewer |
| DayGroup | `packages/ui/src/components/day-group/DayGroup.tsx` | `date`, `today`, `total`. One day inside a GroupedList: Today, Yesterday, then "Wed, Dec 23" |
| StepChart | `packages/ui/src/components/charts/StepChart.tsx` | `months` (oldest first), `currentMonth`, `onSelect`. An amount of 0 says "No records" |
| CategoryBars | `packages/ui/src/components/charts/CategoryBars.tsx` | `label`, `rows` (largest first: `id`, `category`, `amount`, `share`), `smaller`, `onSelect`. A whole track is everything that was spent |
| BudgetBar | `packages/ui/src/components/charts/BudgetBar.tsx` | `name`, `spent`, `limit`, `left`, `over`, `state`: `normal`, `near` (from 80 percent), `over`; `onPress`. The words say what is left or over |
| Track | `packages/ui/src/components/charts/Track.tsx` | `share` from 0 to 1, `fill`: `navy`, `slate`, `danger`. The bar of `CategoryBars` and `BudgetBar` |
| MonthPicker | `packages/ui/src/components/month-picker/MonthPicker.tsx` | `month`, `months` (latest first), `titleOf`, `onChange`. Arrows, and a sheet with every month |
| OptionList | `packages/ui/src/components/option-sheet/OptionList.tsx` | `title`, `options`, `value`, `onChoose`. The sheet of `OptionSheet` and `MonthPicker` |
| CategoryUsage | `apps/web/src/screens/reports/CategoryUsage.tsx` | `usage`, `unit`. What was used and the price of one unit. Hidden without a usage |
| CategoryRecords | `apps/web/src/screens/reports/CategoryRecords.tsx` | `entries`, `records`. The payments and expenses of a total. A tap opens one |
| BudgetList | `apps/web/src/screens/budgets/BudgetList.tsx` | `uses`, `onPress`. The bars of a month, on Home, in Reports and in Budgets |
| BudgetSheet | `apps/web/src/screens/budgets/BudgetSheet.tsx` | `title`, `amount`, `month`, `onSave`, `onRemove`. The limit of one budget |
| RestoreDialog | `apps/web/src/screens/export/RestoreDialog.tsx` | `backup`, `today`, `open`, `busy`, `onCancel`, `onRestore`. What is in a backup, before it is restored |
| SpendingSection | `apps/web/src/screens/reports/SpendingSection.tsx` | The fact as a title, the comparison and the `StepChart`. Home and Reports |
| TrendChart | `packages/ui/src/components/charts/TrendChart.tsx` | `label`, `points` (oldest first: `id`, `label`, `value`), `unit` (`peso`, `kWh`, `m³`). Recharts loads with the first chart. The numbers are also a table for screen readers |
| AskField | `packages/ui/src/components/ask-field/AskField.tsx` | `example`, `onPress`. It is a button |
| Totals | `@listbud/ledger` | `ledgerEntries()`, `monthTotals()`, `sameDaysLastMonth()`, `billSummaries()`, `currentSummary()`, `nextDue()`, `billMonths()`, `stillToPay()`, `expenseDays()`, `mostUsedFirst()`. Screens never add amounts themselves |
| BillSummaryRow | `apps/web/src/screens/bills/BillSummaryRow.tsx` | `summary`, `categoryOf`, `today`. A BillRow that opens its bill at that due date |
| PeriodSummary, DueWords | `apps/web/src/screens/bills/PeriodSummary.tsx` | `summary`, `today`. The large amount, the status and the date in words of one due date |
| BillTrend | `apps/web/src/screens/bills/BillTrend.tsx` | `summaries`, `until`. The last 6 amounts, and the usage in a second chart. Hidden with fewer than 2 amounts |
| PaymentList | `apps/web/src/screens/bills/PaymentList.tsx` | `payments`, `canEdit`, `today`. A payment opens in a sheet, with Delete |
| AmountSheet | `apps/web/src/screens/bills/AmountSheet.tsx` | `period`, `usageUnit`, `open`, `onOpenChange`, `onSave`. The amount of one due date, and the usage for electricity and water |
| useBillActions, useRecordPayment | `apps/web/src/lib/billQueries.ts` | Every change to a bill or a payment, with Undo in the toast |
| useShortDate | `apps/web/src/lib/useShortDate.ts` | A date inside a sentence. DateText is for a date by itself |
| ExpenseFilters | `apps/web/src/screens/expenses/ExpenseFilters.tsx` | `search`, `today`, `onChange`. Dates and category. The address holds the choice |
| ExpenseFields, useExpenseHabits | `apps/web/src/screens/expenses/ExpenseFields.tsx`, `apps/web/src/lib/expenseQueries.ts` | The fields of M-10. The habits are the categories, most used first in 90 days, and the last method |
| useFieldAboveKeyboard | `apps/web/src/lib/useFieldAboveKeyboard.ts` | In StackShell. Brings the focused field back when a slow keyboard makes Android scroll it under the title bar |
| useBillCycle | `apps/web/src/lib/useBillCycle.ts` | In RootLayout. Makes the coming bills at app start and when a new day begins |
| useOpenReceipt | `apps/web/src/lib/useReceiptUrl.ts` | `(receipt, "small" or "full")`. Opens a photo from the device, or fetches the one of another phone and keeps it |
| ReceiptPhoto, useReceiptUrl | `apps/web/src/screens/receipts/ReceiptPhoto.tsx`, `apps/web/src/lib/useReceiptUrl.ts` | A receipt at full width. Keeps its place while loading, and says so when the photo is not on this device |
| ReminderRequest | `apps/web/src/layout/ReminderRequest.tsx` | In the root layout. Explains reminders once, before Android asks. A dialog with slate and link buttons, like `LeaveDialog` |
| ComingReminders, ReminderSettings, PermissionNote | `apps/web/src/screens/reminders/` | The three parts of M-20. The note says why no reminder comes, with one slate button |
| TodaysReminders | `apps/web/src/screens/reminders/TodaysReminders.tsx` | `reminders`, `categoryOf`, `today`. On Home, only where no notifications come |
| useReminderPlan, useNotificationPermission | `apps/web/src/lib/reminderQueries.ts` | The coming reminders with their unpaid bills, and what the phone allows |
| useRefresh, useWithUndo | `apps/web/src/lib/useChange.ts` | Refreshes what a change touches. `run(message, work, undo)` does it and offers Undo |
| useCategoryLookup | `apps/web/src/lib/queries.ts` | Name and icon for a category ID, for the rows |
| useAppForm | `apps/web/src/lib/useAppForm.ts` | Every form. `text(name)` for an Input, `set(name, value)` for other controls inside an element with `data-field={name}`, `errorOf(name)` for the Field. After a failed save the first wrong field gets the focus |
| BillFields | `apps/web/src/screens/bills/BillFields.tsx` | The fields of M-06. Ask uses them again for a draft (item 42) |
| useFormCategories | `apps/web/src/lib/queries.ts` | Categories for a CategoryPicker, with the defaults of each |
| FormError | `apps/web/src/layout/FormError.tsx` | Why a save failed. Above the button |
| DraftLine | `apps/web/src/layout/DraftLine.tsx` | `onStartOver`. On top of a form that opened with a draft of today. The draft comes from `useFormDraft` |
| ErrorScreen | `apps/web/src/layout/ErrorScreen.tsx` | Instead of a screen that failed, or when the records cannot be read. "Try again" and "Go to Home" |
| PasswordInput, EmailCodeInput | `apps/web/src/screens/welcome/` | Used by M-02 |
| PasswordForm, ConfirmEmailForm, ResetForm | `apps/web/src/screens/welcome/` | The forms of M-02. A code from an email finishes a new account and a new password |
| JoinStep | `apps/web/src/screens/welcome/JoinStep.tsx` | The invite code, in M-03 and for a device that has records already |
| RecordsChoiceScreen | `apps/web/src/screens/welcome/RecordsChoiceScreen.tsx` | `/sign-in/records`. What happens to the records on this device. Rows for the choices, a dialog before anything moves |
| AccountSettings | `apps/web/src/screens/settings/AccountSettings.tsx` | The Account group of M-23, with the Wi-Fi photo switch. Version 1 hides the online Ask switch. Hidden in a build without a project |

### Shells and navigation (item 12)

Status `built`. See them at `/dev/shell/form`, `/dev/shell/photo` and `/dev/shell/plain`; the tab shell is every tab screen.

| Part | Path | Notes |
|---|---|---|
| AppShell | `apps/web/src/layout/AppShell.tsx` | `tab`. The page itself scrolls. Each tab keeps its position, and its filters in the session store |
| StackShell | `apps/web/src/layout/StackShell.tsx` | `title`, `action`, `footer` (an ActionBand). In the wide layout it reads its slot: a record has Close, a form has Back, and the title is an h2. Its `header` and `main` count only when it is the whole screen |
| SidebarShell | `apps/web/src/layout/SidebarShell.tsx` | From 1024 px, around the outlet in RootLayout. `place.ts` says where each path goes: a tab, a record or form in the 400 px panel, a page, or the full screen |
| Sidebar, AddMenu | `apps/web/src/layout/` | Only SidebarShell uses them. AddMenu is mint on a tab and slate beside a record, form or page |
| BillsTable | `apps/web/src/screens/bills/BillsTable.tsx` | `label`, `summaries`, `columns`, `today`, `rowsShown`. DataTable with the bills. A row opens the bill, and the open one is marked |
| ExpensesTable, ExpenseEntry | `apps/web/src/screens/expenses/` | The expenses with the total of the filter, and a row to add one after another. Enter saves |
| SettingsSections | `apps/web/src/layout/SettingsSections.tsx` | W-07. The list of sections beside the open one. Only SidebarShell uses it |
| AskPanel | `apps/web/src/screens/ask/AskPanel.tsx` | Ask in the 400 px panel, with SlidePanel. AskSheet is for phones |
| ReceiptPanel | `apps/web/src/screens/receipts/ReceiptPanel.tsx` | W-05. The photo, Share, and the record in the side panel. ReceiptViewerScreen chooses it |
| useRoom | `apps/web/src/layout/room.ts` | The width of the list in rem. `TABLE_ROOM` says from where a list is a table |
| PhotoShell | `apps/web/src/layout/PhotoShell.tsx` | `title`, `action` (one, such as a menu), `photo`, `controls`, `footer`. Turns the status bar icons light |
| CaptureScreen | `apps/web/src/screens/capture/CaptureScreen.tsx` | M-12. A sheet, and from 1024 px (`useIsWide()`) a dialog with a `FileDrop`. Errors show below the choices |
| PlainShell | `apps/web/src/layout/PlainShell.tsx` | `actions` at the bottom |
| ActionBand | `apps/web/src/layout/ActionBand.tsx` | Main button as the child, `secondary` text button |
| TabBar, AddButton, AddSheet | `apps/web/src/layout/` | Only AppShell uses them |
| UnsavedChangesGuard | `apps/web/src/layout/UnsavedChangesGuard.tsx` | `when`, `onLeave`. Goes inside a form; turn it off before leaving after a save |
| RootLayout | `apps/web/src/layout/RootLayout.tsx` | The one Toaster and the Android back button. The public demo skips the reminder prompt |
| HomeScreen | `apps/web/src/screens/home/HomeScreen.tsx` | In the public demo, Home and the wide dashboard explain that records reset on reload and ask for fictional data only |

### Brand (item 11)

Status `built`, in the gallery sections Logo, Month wordmark and Empty lists.

| Component | Path | Notes |
|---|---|---|
| Logo | `packages/ui/src/brand/Logo.tsx` | `variant`: `on-light`, `on-dark`, `mark`; `label`. The word "listbud" in Space Grotesk 700, and "lb" for the mark, until the team supplies artwork |
| MonthWordmark | `packages/ui/src/components/month-wordmark/MonthWordmark.tsx` | `month`; `variant`: `short` (phone), `full` (wide screens). The language is the app's. Hidden from screen readers. M-04, M-16, W-02 |

The text for an empty list is the key `empty` in the namespace of its area, such as `bills:empty.none` and `bills:empty.action`. Icon files are listed in `assets/brand/README.md`.

### Motion (item 09)

Status `built`, in the gallery section Motion. Sheets are under Drawer; press feedback is on every button.

| Name | Path | Notes |
|---|---|---|
| `transition`, `instant` | `packages/ui/src/lib/motion.ts` | `fast`, `base`, `slow`. A test compares them with `tokens.css` |
| `useReducedMotion()` | `packages/ui/src/lib/useReducedMotion.ts` | True for the phone's setting or `data-reduced-motion="true"`. Do not use the hook from `motion/react`: it knows only the phone's setting |
| `useCountingAmount(amount)` | `packages/ui/src/lib/useCountingAmount.ts` | The number to show now. For the eye only: screen readers get the real amount |
| Swap | `packages/ui/src/components/swap/Swap.tsx` | `id`, `children`. Fades from the old content to the new one, such as a status badge |
| SlidePanel | `packages/ui/src/components/slide-panel/SlidePanel.tsx` | `open`, `label`, `children`. Movement for SidePanel; not a dialog |

### Layout (app, item 12)

| Component | Path | Notes |
|---|---|---|
| AppShell | `apps/web/src/layout/AppShell.tsx` | Header, content, tab bar, Add button; keeps scroll position per tab |
| SidebarShell | `apps/web/src/layout/SidebarShell.tsx` | From 1024 px; sidebar, top row, side panel slot |
| StackShell | `apps/web/src/layout/StackShell.tsx` | Compact top bar, content, optional ActionBand |
| PhotoShell | `apps/web/src/layout/PhotoShell.tsx` | Navy; photo slot and control row |
| PlainShell | `apps/web/src/layout/PlainShell.tsx` | Left-aligned content, bottom actions |
| TabBar | `apps/web/src/layout/TabBar.tsx` | Five tabs; overdue count on Bills |
| AddButton | `apps/web/src/layout/AddButton.tsx` | Mint pill; opens AddSheet or a form; hidden for viewers and while the keyboard is open |
| AddSheet | `apps/web/src/layout/AddSheet.tsx` | Photo of a receipt, Expense, Bill |
| ActionBand | `apps/web/src/layout/ActionBand.tsx` | One main button, one optional text button |
| SidePanel | `apps/web/src/layout/SidePanel.tsx` | 400 px; record details or Ask |

### Bills and expenses

| Component | Notes | Used by |
|---|---|---|
| PaymentRow | Date, method, payer, amount, proof thumbnail | M-07 |
| BalanceLine | "₱1,950.75 paid, ₱500.00 left" | M-07, M-08 |

### Receipts

| Component | Notes | Used by |
|---|---|---|
| ReceiptTile | `packages/ui/src/components/receipt-tile/ReceiptTile.tsx`. `name` (null: not linked), `amount`, `takenOn` (read aloud only), `url` (undefined: loading, null: not on this device), `isPdf`, `transfer` (uploading or downloading), `onPress`. A `<li>` | M-14, W-05 |
| ReceiptGroup | `packages/ui/src/components/receipt-tile/ReceiptGroup.tsx`. A month with its tiles, three across, on the canvas | M-14 |
| ReceiptThumbnail | `apps/web/src/screens/receipts/ReceiptThumbnail.tsx`. A `ReceiptTile` with its small photo from the device | M-14 |
| PhotoViewer | `src`, `alt`, `rotateDeg`, `zoom`, `onZoomChange`, `onError`. Pinch and double tap zoom, a finger or the arrow keys move it. The screen has the Zoom button and uses `PHOTO_ZOOM` | M-13, M-15 |
| PhotoControl | One labelled 48 px button on navy: `icon`, `label`, `onPress`, `disabled`. `PhotoShell` puts them in a row | M-13, M-15 |
| LinkSheet | `apps/web/src/screens/capture/LinkSheet.tsx`. New expense, a bill, a payment, save for later. `onChoose` gets the destination. `isSaved` leaves out "Save for later" | M-13, M-15 |
| CaptureSheet | `apps/web/src/screens/capture/CaptureSheet.tsx`. "Take photo" and "Choose photo": a sheet, and from 1024 px a dialog with a `FileDrop` | M-12 and every form |
| CaptureLayer | `apps/web/src/screens/capture/CaptureLayer.tsx`. M-12 and M-13 on top of another screen. `linkedTo`, `onSaved`, `onClose`. Send `START` before showing it | M-06, M-07, M-08, M-10 |
| FormPhotos, useFormPhotos | `apps/web/src/screens/receipts/FormPhotos.tsx`, `apps/web/src/lib/useFormPhotos.ts`. "Add a photo" of a form. Save its `changes` with `useApplyPhotos()` | M-06, M-08, M-10 |
| BillReceipts | `apps/web/src/screens/bills/BillReceipts.tsx`. The photos of one due date and its payments | M-07 |
| ReceiptThumb, ReceiptLook | `apps/web/src/screens/receipts/`. A `PhotoThumb` from the device, and a photo of a form at full size on top of it | Forms, M-07 |
| ReceiptImage, ZoomControl | `apps/web/src/screens/receipts/`. The photo on navy, or what there is in place of it, and its Zoom button | M-13, M-15, `ReceiptLook` |
| LinkedRecord | `apps/web/src/screens/receipts/LinkedRecord.tsx`. The record of a receipt as one row on navy. A tap opens it | M-15 |
| ReceiptPhoto | `apps/web/src/screens/receipts/ReceiptPhoto.tsx`. A receipt at full width. With `onOpen` a tap opens the viewer | M-10, M-11 |

### Charts (`packages/ui/src/components/charts`)

| Component | Props | Used by |
|---|---|---|
| TrendChart, second line | `compare?`, dashed | M-17 |

StepChart rounds column heights for the look. The exact amount is always written under the column.

### Ask

Status `built` (items 41 and 42). All in `apps/web/src/screens/ask/`.

| Component | Notes | Used by |
|---|---|---|
| Ask button | Header icon button, `message-square-text`, named "Ask about your records". Part of AppShell | AppShell, SidebarShell |
| AskSheet | Drawer at full height with the conversation, "Full screen" and a close icon. On the canvas colour, so record cards look as on M-21. In the root layout; `useAsk().setOpen(true)` opens it. It closes when the screen changes. Version 1 keeps all questions on the device | Any screen |
| AskConversation | Questions, answers, records, suggestions, waiting and failure; a `log`, so new answers are announced. The last question scrolls to the top | M-21, AskSheet, SidePanel |
| Answer | `turn`, `records`, `isLatestDraft`. The text, the records and the form of one answer. After Save or Discard it moves into view and takes the focus | AskConversation |
| AnswerRecords | `refs`, `records`. Bills, payments and expenses as normal rows, receipts as small photos. Shows them as they are now, and leaves out deleted ones | AskConversation |
| useAsk, useAskRecords, useSuggestions | `apps/web/src/providers/AskProvider.tsx`. The one conversation, the records Ask reads, and at most three questions that work now | Ask parts, Home |
| AskDraftCard | `turn`, `isLatest`. The fields of M-06 or M-10, filled in, with Save and Discard. Empty ones say "Add this" (`emptyMark` of BillFields and ExpenseFields). Only the latest form has the mint button | AskConversation |
| AskInput | `autoFocus`. Text field and Send (slate). Cancel is in the conversation, next to "Still working" | M-21, AskSheet |

### Household, sync and settings

| Component | Notes | Used by |
|---|---|---|
| MemberRow | `apps/web/src/screens/household/MemberRow.tsx`. Initials, name, role. A menu for owners, not on their own row | M-22 |
| InviteCode | `apps/web/src/screens/household/InviteCode.tsx`. The code in Space Mono in two parts, the end date, Share (mint, where there is a share sheet) and Copy (slate), which says itself that it was copied | M-22 |
| RemoveDialog, LeaveHousehold | `apps/web/src/screens/household/`. Danger dialogs. Leaving counts what was not sent yet, and the only owner reads why they cannot leave | M-22 |
| RemovedDialog | `apps/web/src/layout/RemovedDialog.tsx`. Over every screen, with one button, for a person who is not in the household any more | all |
| SyncLine | `apps/web/src/screens/sync/SyncLine.tsx`. One sentence with the current state and an icon, what waits, and the last time. Settings has a few words instead | M-24 |
| ConflictCard | `apps/web/src/screens/sync/ConflictCard.tsx`. A table with both versions side by side and only the fields that are different (`conflictFields.ts`). Two slate buttons under their own version | M-24 |
| SyncProblems | `apps/web/src/screens/sync/SyncProblems.tsx`. A ListCard with what the server refused and why, and one "Try again" (slate) | M-24 |
| SettingRow, SwitchRow | `packages/ui/src/components/setting-row/SettingRow.tsx`. A row that opens a screen, with a value and a chevron; and a row that is a switch, with an optional `helper`, whose whole height is the touch target | M-20, M-23 |
| IconPicker | `packages/ui/src/components/icon-picker/IconPicker.tsx`. The 16 category pictures as radio buttons, each with a name for screen readers | M-19 |
| AboutSettings, PrivacyScreen | `apps/web/src/screens/settings/AboutSettings.tsx`, `apps/web/src/screens/privacy/PrivacyScreen.tsx`. The version and privacy notice explain on-device Ask, including after sign-in. Without a project the parts about the server are left out | M-23 |
| ReadingSettings | `apps/web/src/screens/settings/ReadingSettings.tsx`. Language, larger text, reduce motion | M-01, M-23 |
| useChangeCategory, useAddCategory | `apps/web/src/lib/categoryQueries.ts`. A switch shows its change at once; a failure puts it back and says why | M-19 |

---

## Approved Icons

One set: `lucide-react`. These names were checked against version 1.96.0.

| Use | Icon |
|---|---|
| Tabs | `House`, `ListChecks`, `Wallet`, `ReceiptText`, `TrendingUp` |
| Actions | `Plus`, `ArrowRight`, `ArrowLeft`, `Camera`, `Images`, `RotateCw`, `ZoomIn`, `ZoomOut`, `Search`, `X`, `Share2`, `Download`, `Pencil` |
| Status | `CircleCheck`, `Calendar`, `Clock`, `TriangleAlert` |
| State | `CloudOff`, `CloudUpload` (waiting to upload), `RefreshCw`, `ImageOff`, `FileText` (a PDF), `Bell`, `LoaderCircle` (loading) |
| Controls | `Check` (selected), `ChevronDown` (Select only), `EllipsisVertical` (the menu of a record) |
| Places | `Settings`, `Users`, `MessageSquareText`, `ChevronRight` (Settings rows only) |
| Bill categories | `Zap` electricity, `Droplet` water, `Wifi` internet, `Smartphone` mobile, `House` rent, `Landmark` loan, `ShieldCheck` insurance, `Repeat` subscription, `GraduationCap` tuition |
| Expense categories | `ShoppingBasket` groceries, `Flame` cooking gas, `Utensils` eating out, `Bus` transport, `HeartPulse` health, `Wrench` home supplies, `Package` other |

Lucide's `Bolt` is a hex nut, not lightning. Electricity uses `Zap`.

---

## Gallery

The component gallery at `/dev/gallery` (M-26) has one section per group above. Every built component appears with every variant and state, in English and Filipino, at normal and larger text. Navy components appear on navy. Controls at the top switch language, text size and reduced motion. The gallery is available in development or with `VITE_ENABLE_GALLERY=true`.
