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
| Drawer | drawer.tsx | `height`: `content` (up to three quarters of the screen), `full` | `DrawerTitle` always. Rows go in `DrawerBody`, which scrolls. Drag, tap outside or Escape closes it |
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

### Brand

**Logo**
- Path: `packages/ui/src/brand/Logo.tsx`
- Variants: `on-light`, `on-dark`, `mark`
- Props: `variant`, `label`
- Notes: the team supplies the artwork. Until then, the word "listbud" in Space Grotesk 700, lowercase. No symbol is invented.

**MonthWordmark**
- Path: `packages/ui/src/components/month-wordmark/MonthWordmark.tsx`
- Variants: `short` (first three letters, phone), `full` (wide screens)
- Props: `month: LocalDate`, `language`
- Classes: `hl-month-wordmark`
- Used by: M-04, M-16, W-02
- Notes: hidden from screen readers; the month is already in the heading. Filipino uses `ene`, `peb`, `mar`, `abr`, `may`, `hun`, `hul`, `ago`, `set`, `okt`, `nob`, `dis`.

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

### Content components (`@listbud/ui`, item 10)

**Card**
- Variants: `default`
- Props: `as`
- Notes: no `onPress`. A tappable group is a list row.

**ListCard / ListRow**
- ListRow props: `leading` (icon tile or thumbnail), `title`, `subtitle`, `trailing`, `onPress?`
- States: default, pressed, focus, disabled

**SectionHeading**
- Props: `title`, `action?`
- Notes: a real `h2`. There is no eyebrow prop.

**StatusBadge**
- Props: `status: BillStatus`
- Classes: Status recipe plus `statusTokens[status].badge`
- Notes: the only way to show a bill status. Icon and word are always there.

**LabelBadge**
- 10 px decorative label for "Sample data"

**Money**
- Props: `amount: Centavos`, `size: "row" | "body" | "stat"`, `short?`
- Notes: the only component that prints an amount. It applies `tabular`, `formatPesos()` and a spoken form for screen readers.

**DateText**
- Props: `date: LocalDate`, `today: LocalDate`, `style: "relative" | "short" | "long"`

**DetailRow**
- Label on the left, value on the right

**CategoryTile**
- Icon in a canvas tile. Sizes 40 and 48. Takes a category, not an icon name

**ChoiceChip / ChipGroup**
- Single and multi-select; wrap or scroll; selected state has a check icon

**SegmentedControl**
- Two or three options, slate track, white segment. Built on radio inputs

**SearchField**
- Pill input with a search icon and a clear button

**EmptyState**
- Props: `message`, `action?`
- Notes: text and one action. No picture

**ErrorNote**
- Props: `message`, `onRetry?`

**OptionSheet**
- Bottom sheet with a list of choices and a check on the current one; replaces a dropdown on phones

**InitialsAvatar**
- 36 px, slate, initials. Takes a person's name

**DataTable**
- Wide screens: sortable headings, keyboard movement, selected row, optional total row
- Used by: W-02, W-03, W-04

### Forms (item 10)

| Component | Notes | Used by |
|---|---|---|
| Field | Label, control, helper, error; links them for screen readers | All forms |
| AmountField | Large Space Grotesk input, number keypad, formats on blur, returns centavos or null | M-06, M-08, M-10 |
| DateField | Today and Yesterday chips plus the phone's date picker; returns `LocalDate` | M-06, M-08, M-10 |
| CategoryPicker | Six most used, then all, with search | M-06, M-10 |
| MethodPicker | Payment method chips | M-08, M-10 |
| RepeatPicker | Five choices plus the line with the next three dates | M-06 |
| ReminderPicker | Chips: 3 days before, 1 day before, on the day | M-06, M-20 |
| PhotoField | Thumbnail row and "Add a photo"; up to 5 | M-06, M-08, M-10 |
| MoreDetails | Closed section that remembers its state | All forms |

### Bills and expenses

| Component | Notes | Used by |
|---|---|---|
| NextDueCard | Navy card. States: overdue, due soon, upcoming, nothing due, no bills yet, viewer (no button) | M-04, W-02 |
| BillRow | Icon tile, name, due date in words, amount or "Not set yet", StatusBadge | M-01, M-04, M-05 |
| ExpenseRow | Icon tile or thumbnail, shop, category and date, amount | M-04, M-09, M-17 |
| PaymentRow | Date, method, payer, amount, proof thumbnail | M-07 |
| DayGroup | Day heading with total, then rows | M-09 |
| BalanceLine | "₱1,950.75 paid, ₱500.00 left" | M-07, M-08 |

### Receipts

| Component | Notes | Used by |
|---|---|---|
| ReceiptTile | Photo, name, amount; states: linked, not linked, waiting to upload, downloading, missing file, PDF | M-14, W-05 |
| PhotoViewer | Pinch, double tap and button zoom; pan; rotate view | M-13, M-15 |
| PhotoControls | Row of labelled 48 px buttons on navy | M-13, M-15 |
| LinkSheet | New expense, a bill, a payment, save for later | M-13, M-15 |

### Charts (`packages/ui/src/components/charts`)

| Component | Props | Used by |
|---|---|---|
| StepChart | `months: { month, amount }[]`, `currentMonth`, `onSelect?`. Plain elements, no Recharts. Heights in steps of 1/20 of the largest month | M-04, M-16, W-02, W-06 |
| TrendChart | `points`, `compare?`, `unit` | M-07, M-17 |
| CategoryBars | `rows: { category, amount, share }[]`, `onSelect?` | M-16, W-06 |
| BudgetBar | `category`, `spent`, `limit`; states: normal, 80 percent or more, over | M-04, M-16, M-18 |

StepChart rounds column heights for the look. The exact amount is always written under the column.

### Ask

| Component | Notes | Used by |
|---|---|---|
| AskField | Looks like a field, is a button; example question changes with the data | M-04 |
| AskButton | Header icon button, `message-square-text`, named "Ask about your records" | AppShell, SidebarShell |
| AskSheet | Drawer with the conversation | Any screen |
| AskConversation | Questions, answers, record rows, drafts, suggestions; announces new answers | M-21, AskSheet, SidePanel |
| AskDraftCard | Bill or expense form, filled in; Save and Discard; saved state | AskConversation |
| AskInput | Text field and Send; states: empty, typing, waiting (Cancel), offline | AskConversation |

### Household, sync and settings

| Component | Notes | Used by |
|---|---|---|
| MemberRow | Initials, name, role, menu for owners | M-22 |
| InviteCode | Code in Space Mono with Copy, Share and the end date | M-22 |
| SyncLine | One sentence with the current state | M-23, M-24 |
| ConflictCard | Both versions side by side with changed fields marked by a word, not only colour | M-24 |
| MonthPicker | Previous, current, next, and a list of months | M-16, M-18 |
| SettingRow | Label, value or switch, chevron when it opens a screen | M-20, M-23 |

---

## Approved Icons

One set: `lucide-react`. These names were checked against version 1.96.0.

| Use | Icon |
|---|---|
| Tabs | `House`, `ListChecks`, `Wallet`, `ReceiptText`, `TrendingUp` |
| Actions | `Plus`, `ArrowRight`, `ArrowLeft`, `Camera`, `Images`, `RotateCw`, `Search`, `X`, `Share2`, `Download`, `Pencil` |
| Status | `CircleCheck`, `Calendar`, `Clock`, `TriangleAlert` |
| State | `CloudOff`, `RefreshCw`, `ImageOff`, `Bell`, `LoaderCircle` (loading) |
| Controls | `Check` (selected), `ChevronDown` (Select only) |
| Places | `Settings`, `Users`, `MessageSquareText`, `ChevronRight` (Settings rows only) |
| Bill categories | `Zap` electricity, `Droplet` water, `Wifi` internet, `Smartphone` mobile, `House` rent, `Landmark` loan, `ShieldCheck` insurance, `Repeat` subscription, `GraduationCap` tuition |
| Expense categories | `ShoppingBasket` groceries, `Flame` cooking gas, `Utensils` eating out, `Bus` transport, `HeartPulse` health, `Wrench` home supplies, `Package` other |

Lucide's `Bolt` is a hex nut, not lightning. Electricity uses `Zap`.

---

## Gallery

The component gallery at `/dev/gallery` (M-26) has one section per group above. Every built component appears with every variant and state, in English and Filipino, at normal and larger text. Navy components appear on navy. Controls at the top switch language, text size and reduced motion. The gallery is available in development or with `VITE_ENABLE_GALLERY=true`.
