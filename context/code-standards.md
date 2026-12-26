# Code Standards

Implementation rules for the whole monorepo. The AI agent follows these in every session without exception. They exist to stop pattern drift across sessions and across packages written over many weeks.

---

## Engineering Mindset

The agent works as a senior engineer on a product that holds a family's financial records. That means:

- **Read before writing.** Read `project-overview.md` and the relevant part of `architecture.md` before implementing anything. Read `DESIGN.md`, `ui-rules.md`, `ui-tokens.md` and `ui-registry.md` before any UI work.
- **Scope is sacred.** Build only the feature named in the current build-plan step. No "while I'm here" refactors, no extra screens, no new dependencies without approval.
- **UI first, with sample data.** Every screen starts complete with sample data from `@listbud/mocks`, checked by eye in the gallery or on the device, before any logic is wired.
- **Every feature is testable immediately.** If a feature cannot be seen in the gallery, on a screen, or in a passing test right after implementation, it is not done.
- **Clean over clever.** Any member of the team must be able to read any file. Prefer a long, obvious function over a short, magical one.
- **One thing at a time.** Finish one numbered build-plan item fully, update `progress-tracker.md`, then start the next.
- **Money code is safety code.** A rounding error or a due date that is off by one day costs a family real money. Money, date, status and sync code gets unit tests before it gets UI.
- **Never lose what someone typed.** A failed save keeps the form. A failed upload keeps the photo. A conflict keeps both versions.
- **Failures are expected.** Phones run out of space, permissions are refused, connections drop halfway. Every device and data call handles failure, and the UI shows a human message and a way forward.

---

## Repository Conventions

- Package manager: **Bun** only. Never commit `package-lock.json`, `yarn.lock` or `pnpm-lock.yaml`.
- Run tasks through Turborepo from the root: `bun run dev`, `bun run typecheck`, `bun run test`, `bun run lint`.
- Internal dependencies use `"workspace:*"`.
- Internal packages are consumed from source; do not add build steps to `packages/*`.
- Root scripts (`package.json`):

| Script | Runs |
|---|---|
| `dev` | Vite in the browser with sample data and mock devices |
| `build` | Browser build with the service worker |
| `android:sync` | Android web build, then `cap sync android` |
| `android:run` | The same, then install and open on a connected phone |
| `typecheck` | `turbo run typecheck` |
| `test` | `turbo run test` |
| `lint` | `biome check .` |
| `e2e` | Playwright flows in `apps/web/tests/e2e`, on a build with the real records |
| `format` | `biome check --write .` |
| `check:deps` | Dependency-direction check (`infra/scripts/check-deps.ts`) |
| `check:design` | Impeccable's detector on the running app |
| `screenshots` | Playwright screenshot specs in `apps/web/tests/screenshots` |

---

## TypeScript

- `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`, `noImplicitOverride: true` in `tooling/typescript/base.json`. No package may relax these.
- Never use `any`. Use `unknown` and narrow, or a Zod schema.
- No type assertions (`as Foo`) except at well-commented boundaries. Never `as unknown as`.
- No non-null assertions (`!`) except in tests.
- Explicit parameter and return types on all exported functions.
- `type` for object shapes and unions; `interface` only when a component's props must be extended.
- Use string literal unions, not `enum`. Domain unions live in `@listbud/domain` and `@listbud/ledger`.
- `const` by default; `let` only when reassigned.
- No floating promises. Every promise is awaited, returned, or explicitly `void`-ed with a comment explaining why.
- Use `satisfies` to check object literals against types without widening (category definitions, token maps).
- Two kinds of time, never mixed. A moment is an ISO string in UTC (`createdAt`). A calendar date is a `LocalDate` string (`dueOn`, `spentOn`, `paidOn`).
- IDs are ULIDs from `newId()`, except bill period IDs, which come from `billPeriodId()`.

---

## React Conventions

- React 19, function components and hooks only.
- No default exports for components. Exception: TanStack Router route files, which export `Route`.
- One component per file. The file name is the component name in PascalCase.
- Route files are thin: params, search params, and `component: SomeScreen` imported from `src/screens`.
- Screens compose components; they do not contain styling recipes longer than a few utility classes. Repeated recipes become components in `@listbud/ui`.
- Data comes through query hooks in `apps/web/src/lib/queries.ts`; screens never call repositories directly.
- `useEffect` is for connecting to something outside React (devices, timers, subscriptions). Never use it to work out a value from other values.
- `today` is passed down from one provider that updates at midnight in Manila. Components never call `new Date()`.
- No prop drilling past two levels; use a provider listed in `architecture.md`.
- Lazy-load Reports, Ask, the photo viewer and the wide tables, so the first screen loads quickly.

---

## File and Folder Naming

| Thing | Convention | Example |
|---|---|---|
| Folders | kebab-case | `next-due-card`, `bill-cycles` |
| Component files | PascalCase | `StatusBadge.tsx`, `BillRow.tsx` |
| Hooks | camelCase starting with `use` | `useSaveExpense.ts` |
| Utilities | camelCase | `billStatus.ts`, `parsePesos.ts` |
| XState machines | camelCase ending in `Machine` | `receiptCaptureMachine.ts`, `askMachine.ts` |
| Zod schemas | camelCase ending in `Schema` | `expenseInputSchema` |
| Types inferred from schemas | PascalCase | `type Expense = z.infer<typeof expenseSchema>` |
| Tests | same name plus `.test.ts(x)` beside the file | `billStatus.test.ts` |
| Category IDs | kebab-case | `cooking-gas` |
| i18n keys | `namespace:area.key` in camelCase segments | `bills:form.firstDueOn.label` |
| Event names | snake_case | `payment_recorded` |
| Amount fields | end in `Centavos` | `amountCentavos` |
| Calendar date fields | end in `On` | `dueOn`, `paidOn` |
| Moment fields | end in `At` | `updatedAt`, `deletedAt` |
| Database columns | snake_case of the field | `amount_centavos`, `due_on` |
| SQL migrations | number and topic | `0002_expenses.sql` |
| Constants | SCREAMING_SNAKE_CASE | `DUE_SOON_DAYS` |

- Barrel files (`index.ts`) only at package roots.

---

## Component Structure

Every component file follows this order:

```tsx
// 1. External imports
import { useTranslation } from "react-i18next";

// 2. Workspace imports
import type { BillStatus } from "@listbud/domain";
import { cn } from "@listbud/ui/lib/cn";
import { statusTokens } from "@listbud/ui/tokens";

// 3. Relative imports (same folder only)
import { StatusIcon } from "./StatusIcon";

// 4. Types
type Props = {
  status: BillStatus;
};

// 5. Component
export function StatusBadge({ status }: Props) {
  const { t } = useTranslation("bills");
  return (
    <span
      className={cn(
        "inline-flex min-h-6 items-center gap-1 whitespace-nowrap rounded-full border px-2 text-status",
        statusTokens[status].badge,
      )}
    >
      <StatusIcon status={status} />
      {t(`status.${status}`)}
    </span>
  );
}
```

- Props type sits directly above the component unless shared.
- `className` passthrough is allowed only on layout-level components; others expose variants instead.
- No inline `style` except for values measured or calculated at runtime (column heights in `StepChart`, zoom position).
- Variants are implemented with a small typed map or `cva`. Do not scatter conditional class strings through JSX.
- Every interactive component has default, hover, pressed, focus, disabled and, where it can wait, loading states.

---

## Styling

- Tokens only, as defined in `ui-tokens.md`. The default Tailwind palette does not exist.
- Use `cn()` to combine classes. Plain `tailwind-merge` does not know our text sizes and removes them.
- Only the arbitrary values listed in `ui-tokens.md` are allowed.
- Chart code reads colours with `readToken()`; never hex literals.
- No CSS modules, no styled-components, no inline `<style>` tags.

---

## Imports and Aliases

- Cross-package imports use the package name: `@listbud/ui`, `@listbud/ledger`.
- Inside the app, use the `@/` alias for `src/`: `@/screens/home/HomeScreen`.
- Relative imports only within the same folder or package (`./recurrence`, `../db`).
- Respect the dependency graph in `architecture.md`. `bun run check:deps` must pass.
- Type-only imports use `import type`.

---

## The Result Type and Error Handling

All data, device, sync and Ask functions that can fail return a `Result`. They never throw across a package boundary.

```ts
// packages/domain/src/result.ts
export type AppErrorCode =
  | "cancelled"
  | "permission-denied"
  | "not-found"
  | "device-unavailable"
  | "offline"
  | "not-signed-in"
  | "conflict"
  | "invalid-data"
  | "storage-full"
  | "limit-reached"
  | "unknown";
export type AppError = { code: AppErrorCode; messageKey: ErrorKey; cause?: unknown; context: string };
export type Result<T, E extends AppError = AppError> = { ok: true; data: T } | { ok: false; error: E };
export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const err = (error: AppError): Result<never> => ({ ok: false, error });
```

`messageKey` is an i18n key for the person. `ErrorKey` comes from `@listbud/i18n` with `import type`, so a key without a text is a type error. Schemas write theirs with `message("errors:name.required")`. `cause` is the original error, logged and never shown. `context` looks like `"[device/camera.take]"`. An example of a function that returns a `Result` is `takeReceiptPhoto()` in `library-docs.md`.

Rules:

- Never use empty `catch` blocks.
- Log every caught error with a context prefix in square brackets: `[package/area.function]`.
- UI shows `t(error.messageKey)`, never `error.cause` or `String(error)`.
- `cancelled` is not shown at all. The person knows they closed the camera.
- Pure functions (money, dates, status, totals) do not return `Result`. Their input is checked at the boundary, and they are tested so they cannot fail on valid input. `parsePesos()` returns `null` for text that is not an amount.
- XState actors catch errors and move to a state that keeps the person's work.
- React error boundaries wrap each shell. The fallback says what happened, offers "Go to Home", and keeps drafts.
- Being offline is not an error. Never show an error because a sync could not start.

---

## Logging

- Use `log`, `logWarn`, `logError` from `@listbud/domain`. No bare `console.*` in committed code.
- Every message starts with the context prefix: `logError("[sync/push]", error)`.
- Never log personal data: names, amounts, shops, notes, reference numbers, emails, invite codes, questions to Ask, image content. Log IDs, counts and codes only.
- Logs go to the console in development and to a buffer of the last 200 lines, shown in Settings › About › Debug log.

---

## Feature Authoring Standard

Every kind of record (bills, payments, expenses, receipts, budgets) follows the same path from the database to the screen. This is the most repeated pattern in the codebase; keep it identical.

```
packages/domain/src/expense/
├── schema.ts                 # expenseSchema, expenseInputSchema, types
└── schema.test.ts
packages/data/src/expenses/
├── repository.ts             # ExpenseRepository on Dexie
├── sampleRepository.ts       # the same interface on sample data
packages/data/src/repositoryContract.ts  # one set of tests, run against both
packages/sync/src/mappers/
└── expense.ts                # record <-> database row
supabase/migrations/
└── 0002_expenses.sql
apps/web/src/
├── lib/queries.ts            # useExpenses, useSaveExpense
├── routes/expenses/
└── screens/expenses/
    ├── ExpensesScreen.tsx
    ├── ExpenseFormScreen.tsx
    ├── ExpenseDetailScreen.tsx
    └── ExpensesSkeleton.tsx
packages/i18n/src/resources/{en,fil}/expenses.ts
```

### schema.ts

```ts
// packages/domain/src/expense/schema.ts
import { z } from "zod";
import { categoryIdSchema } from "../category/schema";
import { localDateSchema } from "../dates";
import { message } from "../message";
import { centavosSchema } from "../money";
import { paymentMethodSchema } from "../payment/schema";
import { syncedFields } from "../synced";

/** What the form produces. */
export const expenseInputSchema = z.object({
  id: z.string().optional(), // present when editing
  amountCentavos: centavosSchema.positive(message("errors:amount.aboveZero")),
  categoryId: categoryIdSchema, // a built-in ID or the ULID of a custom category
  spentOn: localDateSchema,
  merchant: z.string().trim().max(80).default(""),
  method: paymentMethodSchema.default("cash"),
  paidBy: z.string().nullable().default(null),
  note: z.string().trim().max(500).default(""),
});

/** What is stored. syncedFields are householdId, rev, updatedAt and deletedAt. */
export const expenseSchema = expenseInputSchema.extend({
  id: z.string(),
  ...syncedFields,
});

export type ExpenseInput = z.infer<typeof expenseInputSchema>;
export type Expense = z.infer<typeof expenseSchema>;
```

### Repository save

The record and its outbox entry are written together. `createLocalTable()` in `packages/data/src/local/` does this for every record, with `noteChange()` for the entry. Rules that the sample and local repositories share, such as an order or a filter, are in a file of their own beside them.

### Mapper

```ts
// packages/sync/src/mappers/expense.ts
import { type Expense, expenseSchema } from "@listbud/domain";

/** Only the fields the app may set. The server fills in rev and updated_at. */
export function expenseToRow(expense: Expense): Record<string, unknown> {
  return {
    id: expense.id,
    household_id: expense.householdId,
    category_id: expense.categoryId,
    amount_centavos: expense.amountCentavos,
    spent_on: expense.spentOn,
    merchant: expense.merchant,
    note: expense.note,
    payment_method: expense.method,
    paid_by: expense.paidBy,
    deleted_at: expense.deletedAt,
  };
}

/** Checks the row on the way in, so a bad row stops here and not in a screen. */
export function expenseFromRow(row: Record<string, unknown>): Expense {
  return expenseSchema.parse({
    id: row.id,
    householdId: row.household_id,
    categoryId: row.category_id,
    amountCentavos: row.amount_centavos,
    spentOn: row.spent_on,
    merchant: row.merchant,
    note: row.note,
    method: row.payment_method,
    paidBy: row.paid_by,
    rev: row.rev,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  });
}
```

A test maps every sample record to a row and back, and compares the two.

### Feature checklist (definition of done for a record type)

- [ ] Domain schema and input schema, with tests for each rejected case.
- [ ] Sample and local repositories pass the same tests.
- [ ] Save, edit, delete and undo write the outbox entry in the same transaction.
- [ ] Mapper round trip test.
- [ ] Migration with Row Level Security, grants, index and trigger.
- [ ] Access tests for owner, member, viewer and stranger.
- [ ] Empty, loading, error and viewer states on every screen.
- [ ] All strings in `en` and `fil`.
- [ ] Query keys invalidated, including `ledger`.
- [ ] `ui-registry.md` and `progress-tracker.md` updated.

---

## Money and Date Code

- Amounts are whole centavos in every variable, field, column and test.
- `parsePesos()` and `formatPesos()` are the only places that know a peso has 100 centavos.
- Never use `toFixed`, `parseFloat` or `Math.round` on an amount. If something must be divided, write a named function that says where the leftover centavo goes, and test it.
- Percentages are for display only. Work them out from centavos at the last moment.
- Totals come from `ledgerEntries()`. A screen never writes its own `reduce` over payments.
- `LocalDate` strings are compared with `<` and `>`, and changed with `addDays()` and `addMonths()`.
- A `LocalDate` never goes into `new Date()` outside `packages/domain/src/dates.ts`.
- `today` is always a parameter in pure functions.

---

## Device, Image and Notification Code

- All device access through `@listbud/device`. Screens call hooks such as `useReceiptCamera()`, `useNetworkState()`, `useNotificationPermission()`.
- Every adapter has `native`, `web` and `mock` versions with the same interface and the same tests where possible.
- Only `packages/device` and `apps/web/src/lib/supabase.ts` import from `@capacitor/*`. Preferences storage in `apps/web/src/stores` is the one other exception.
- Files are written before the record that points to them, and removed after it.
- Object URLs are revoked when the component unmounts.
- Notifications are planned by a pure function and scheduled by one call that replaces them all.

---

## State Machines (XState v5)

- Machines live next to the feature they control: capture in `@listbud/receipts`, the sync run in `@listbud/sync`, the conversation in `@listbud/agent`.
- Define with `setup({ types, actions, guards, actors }).createMachine(...)`. Give guards and longer actions a name.
- Context is serialisable: IDs, not blobs or streams.
- Every machine has a test that walks the main path and the failure paths.
- UI reads machine state with `useSelector`, never the whole snapshot.
- Do not use a machine for a form or for two booleans.

---

## Data Access

- Screens use query hooks (`useBills`, `useExpenses`, `useSavePayment`); hooks call repositories from `DataProvider`.
- Query keys come from one factory: `queryKeys.expenses.list(filter)`.
- Mutations invalidate the changed entity and `queryKeys.ledger.all`.
- Repository methods return `Result<T>`; hooks expose `error` as an `AppError`.
- Every record is checked with its schema before it is written, and after it arrives from the server.
- Every query filters by the current household and hides rows with `deletedAt`. This happens in the repository, not in screens.
- A new field needs a default for old records. Add it in a Dexie upgrade and in a migration, in the same pull request.

---

## Sync Code

- Sync never runs in a component. `SyncProvider` owns it.
- Every step can be repeated safely. Write the test for "the reply was lost" first.
- Nothing is removed from the outbox before the server has confirmed it.
- The server's clock decides `updated_at`. The device's clock is never compared with it.
- Pull applies a page in one transaction and saves the cursor in the same transaction.
- Do not subscribe to Realtime in version 1. Polling while the app is open is enough, and simpler to reason about.

---

## Internationalisation

- No hard-coded user-facing strings. Every string is a key in `@listbud/i18n` with both `en` and `fil` values.
- Keys are typed; a missing key is a type error.
- Interpolation for names, dates and amounts: `t("home:nextDue.overdue", { name, count })`. Never join translated pieces.
- Plurals through i18next plural rules.
- Filipino copy is written or reviewed by a native speaker on the team. If a Filipino string is missing, use the English value and add the key to the review list in `progress-tracker.md`.

---

## Ask Code

- Lookups are pure reads built on `@listbud/ledger`. A lookup never writes.
- The local brain is data (intents, words, templates), not a chain of `if` statements.
- Every example question in `architecture.md` has a test in both languages.
- Every answer passes `askAnswerSchema` and `amountsAreGrounded()` before it reaches a screen. There is no way around them. The text of a model passes `isSafeModelText()` too.
- `answerRemotely()` receives a `callAsk` function. It does not import Supabase.
- Adding a lookup means updating the schema, the tool list in the Edge Function, the table in `architecture.md`, and the tests.
- No AI provider call from the app, ever.

---

## Analytics Events

These are the only event names. Add new names here and in `project-overview.md` before using them. Events go to the local debug log through `track()` from `@listbud/domain`.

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

Event properties never include names, amounts, shops, notes or questions.

---

## Shared Constants

Defined once, imported everywhere. Never repeat these numbers in code.

| Constant | Value | Where |
|---|---|---|
| `DUE_SOON_DAYS` | 7 | `@listbud/ledger` |
| `PERIODS_AHEAD_DAYS` | 60 | `@listbud/ledger` |
| `DEFAULT_REMINDER_DAYS` | [3, 1, 0] | `@listbud/ledger` |
| `DEFAULT_REMINDER_TIME` | "09:00" | `@listbud/ledger` |
| `MAX_SCHEDULED_REMINDERS` | 50 | `@listbud/ledger` |
| `BUDGET_NEAR_LIMIT` | 0.8 | `@listbud/ledger` |
| `RECEIPT_MAX_EDGE_PX` | 2000 | `@listbud/receipts` |
| `RECEIPT_THUMB_EDGE_PX` | 320 | `@listbud/receipts` |
| `RECEIPT_JPEG_QUALITY` | 0.8 | `@listbud/receipts` |
| `RECEIPT_MAX_BYTES` | 5242880 | `@listbud/receipts` and the bucket limit |
| `MAX_RECEIPTS_PER_RECORD` | 5 | `@listbud/domain` |
| `SYNC_DEBOUNCE_MS` | 5000 | `@listbud/sync` |
| `SYNC_INTERVAL_MS` | 300000 | `@listbud/sync` |
| `SYNC_MAX_WAIT_MS` | 900000 | `@listbud/sync` |
| `SYNC_MAX_ATTEMPTS` | 10 | `@listbud/sync` |
| `PULL_PAGE_SIZE` | 500 | `@listbud/sync` |
| `PULL_OVERLAP_MS` | 120000 | `@listbud/sync` |
| `ASK_MAX_LOOKUP_ROUNDS` | 4 | `@listbud/agent` |
| `ASK_HISTORY_TURNS` | 10 | `@listbud/agent` |
| `MAX_LOOKUP_ROWS` | 20 | `@listbud/agent` |
| `MAX_EXPENSES_FOUND` | 10 | `@listbud/agent` |
| `UNDO_MS` | 5000 | `@listbud/ui` |
| `MIN_TOUCH_PX` | 48 | `@listbud/ui` |

The daily limit of 100 model calls lives in the database function `use_ask_quota` only.

---

## Capacitor and Android

- The `apps/web/android` project is committed. `cap sync` changes parts of it; review those changes like any other.
- Hand-made changes to the Android project are listed in `library-docs.md`, so they can be made again.
- Every new permission is listed in `library-docs.md` with its reason.
- No custom native code in version 1. If a plugin is missing something, note it in `progress-tracker.md` first.
- `versionCode` goes up with every APK that leaves the team's computers.
- The signing key is never in the repository. Keep two copies in different places. Losing it means no more updates for people who installed the app.

---

## Database Standards (Phase 8 and later)

- One migration per topic in `supabase/migrations`. Never edit a migration that has been applied to the online project.
- Table names snake_case plural; columns snake_case.
- Every synced table follows the pattern in `architecture.md`: key, household, `rev`, `last_mutation_id`, `updated_at`, `deleted_at`, index, trigger, policies, grants.
- Amounts are `bigint` with a check. Calendar dates are `date`. Moments are `timestamptz`.
- Row Level Security and grants are in the same migration as the table.
- `security definer` functions set `search_path = ''`, check `auth.uid()`, and revoke `execute` from `public` and `anon`.
- Generated types are committed and never edited by hand.
- Try every migration on the local stack with `supabase db reset` before `db push --remote`.

---

## Security and Privacy in Code

- No secrets in any `VITE_` variable, in the app, or in Git. `.env*` files are ignored, except `.env.example`.
- No personal data in logs, analytics, error messages, URLs or query keys.
- Do not trust the interface. Every rule about who may do what is in the database too.
- Text from people is shown as text. Never use `dangerouslySetInnerHTML`.
- CSV cells that start with `=`, `+`, `-` or `@` are escaped.
- Sample data never contains a real bill, account number, receipt or person.
- Clipboard: only when the person taps Copy.

---

## Testing Standards

- Vitest for all TypeScript. Tests beside the file they test.
- Required tests:
  - Every function in `@listbud/ledger`, and the money and date helpers.
  - Every repository, against both implementations.
  - Every sync step, including a lost reply.
  - Every table's access rules.
  - Every XState machine's main and failure paths.
  - Every Ask intent, and the amount check.
  - Components with logic (`AmountField`, `DateField`, `RepeatPicker`, `Money`).
- Property tests where they pay off: parse and format are opposites; two devices end up the same whatever the order.
- Playwright flows run at 390 by 844 on a build with the real records. Screenshots use sample data and mock devices.
- Screenshot specs are deterministic: fixed seed, fixed date (`2026-12-25T09:00:00+08:00`), reduced motion.
- No snapshot tests of large component trees; assert roles, text and states.

---

## Git Conventions

- Branch per build-plan item: `feat/17-bill-form`, `fix/pull-cursor-overlap`.
- Conventional commit messages: `feat(bills): add repeat picker`, `test(ledger): clamp month ends`, `docs(context): update progress tracker`.
- One build-plan item per pull request where possible; update `progress-tracker.md` in the same PR.
- Never commit build output, `.env` files, signing keys, or photos of real receipts.

---

## Comments

- No comments that repeat what the code says.
- Comments explain why: a decision that is not obvious, a platform problem, a rule from the product files.
- Platform workarounds link to the `library-docs.md` section that explains them.
- No TODO comments in committed code. Open work goes into `progress-tracker.md`.

---

## Performance Budgets

| Metric | Budget |
|---|---|
| Cold start to Home on a mid-range Android phone | under 3 s |
| Initial JavaScript (gzipped, excluding lazy screens) | under 300 KB |
| Save to the device, until the toast | under 200 ms |
| Home with 5 years of records (about 12,000) | under 300 ms after the data opens |
| Scrolling 1,000 expenses | no dropped frames that can be seen |
| Preparing a 12-megapixel photo | under 2 s |
| Offline Ask answer | under 300 ms |
| Receipt photo after preparation | under 1 MB in most cases |

---

## Dependencies

Never install a package without checking: does `@listbud/ui`, shadcn, the browser or Capacitor already do this? Approved dependencies:

**App and packages**
- `react`, `react-dom`
- `@tanstack/react-router`, `@tanstack/router-plugin`, `@tanstack/react-query`
- `zustand`
- `xstate`, `@xstate/react`
- `zod`
- `react-hook-form`, `@hookform/resolvers`
- `tailwindcss`, `@tailwindcss/vite`
- shadcn/ui generated components and what they need: `@radix-ui/*` or `radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`, `vaul`, `sonner`
- `motion`
- `lucide-react`
- `recharts`
- `i18next`, `react-i18next`
- `dexie`, `dexie-react-hooks`
- `ulid`
- `date-fns`, for display helpers only. Date arithmetic uses our own helpers
- `@fontsource-variable/inter`, `@fontsource-variable/space-grotesk`, `@fontsource/space-mono`
- `@supabase/supabase-js`
- `vite-plugin-pwa`

**Capacitor**
- `@capacitor/core`, `@capacitor/cli`, `@capacitor/android`
- `@capacitor/camera`, `@capacitor/filesystem`, `@capacitor/local-notifications`, `@capacitor/network`, `@capacitor/preferences`, `@capacitor/app`, `@capacitor/share`, `@capacitor/haptics`, `@capacitor/keyboard`

**Tooling**
- `vite`, `@vitejs/plugin-react`, `turbo`, `@biomejs/biome`, `typescript`
- `vitest`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `fake-indexeddb`, `@electric-sql/pglite`, `@playwright/test`
- `supabase` (command line)
- `@types/react`, `@types/react-dom`, `@types/node`

Do not install any other package without adding it here first with a one-line reason.

---

## Templates

Starting points for the most common files. Copy, rename, and keep the structure.

### Screen with route

```tsx
// apps/web/src/routes/_tabs/expenses.index.tsx
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { ExpensesScreen } from "@/screens/expenses/ExpensesScreen";

const searchSchema = z.object({
  q: z.string().optional(),
  month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  category: z.string().optional(),
});

export const Route = createFileRoute("/_tabs/expenses/")({
  validateSearch: searchSchema,
  component: ExpensesScreen,
});
```

```tsx
// apps/web/src/screens/expenses/ExpensesScreen.tsx
import { DayGroup, EmptyState, ErrorNote, ExpenseRow, SearchField } from "@listbud/ui";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useExpensesByDay } from "@/lib/queries";
import { ExpensesSkeleton } from "./ExpensesSkeleton";

export function ExpensesScreen() {
  const { t } = useTranslation(["expenses", "errors"]);
  const search = useSearch({ from: "/_tabs/expenses/" });
  const navigate = useNavigate({ from: "/expenses" });
  const days = useExpensesByDay(search);

  if (days.isPending) return <ExpensesSkeleton />;
  if (days.isError) return <ErrorNote message={t(days.error.messageKey)} onRetry={() => void days.refetch()} />;

  return (
    <div className="grid gap-4">
      <SearchField
        label={t("search.label")}
        value={search.q ?? ""}
        onChange={(q) => void navigate({ search: (previous) => ({ ...previous, q: q || undefined }), replace: true })}
      />
      {days.data.length === 0 ? (
        <EmptyState message={t(search.q ? "empty.noMatch" : "empty.none", { q: search.q })} />
      ) : (
        days.data.map((day) => (
          <DayGroup key={day.date} date={day.date} total={day.totalCentavos}>
            {day.expenses.map((expense) => (
              <ExpenseRow key={expense.id} expense={expense} />
            ))}
          </DayGroup>
        ))
      )}
    </div>
  );
}
```

The shell (title, Ask, tab bar, Add button) comes from the `_tabs` layout route, not from the screen.

### Query hooks

```ts
// apps/web/src/lib/queries.ts (excerpt)
export function useSaveExpense() {
  const repositories = useRepositories();
  const queryClient = useQueryClient();
  return useMutation({
    networkMode: "always",
    mutationFn: async (input: ExpenseInput) => unwrap(await repositories.expenses.save(input)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.expenses.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.ledger.all }),
      ]);
    },
  });
}
```

### Pure function with its test

```ts
// packages/ledger/src/billStatus.ts

import { type BillStatus, type Centavos, daysBetween, type LocalDate } from "@listbud/domain";

export const DUE_SOON_DAYS = 7;

export type BillStatusInput = {
  dueOn: LocalDate;
  amountCentavos: Centavos | null; // null until the bill arrives
  paidCentavos: Centavos;
  today: LocalDate;
};

export function billStatus({ dueOn, amountCentavos, paidCentavos, today }: BillStatusInput): BillStatus {
  if (amountCentavos !== null && paidCentavos >= amountCentavos) return "paid";
  const daysLeft = daysBetween(today, dueOn);
  if (daysLeft < 0) return "overdue";
  if (daysLeft <= DUE_SOON_DAYS) return "due-soon";
  return "upcoming";
}
```

```ts
// packages/ledger/src/billStatus.test.ts
import { describe, expect, it } from "vitest";
import { billStatus } from "./billStatus";

const base = { dueOn: "2026-12-28", amountCentavos: 100_00, paidCentavos: 0, today: "2026-12-25" };

describe("billStatus", () => {
  it("is due soon on the due date itself", () => {
    expect(billStatus({ ...base, today: "2026-12-28" })).toBe("due-soon");
  });
  it("is overdue one day later", () => {
    expect(billStatus({ ...base, today: "2026-12-29" })).toBe("overdue");
  });
  it("is not paid when one centavo is missing", () => {
    expect(billStatus({ ...base, paidCentavos: 99_99 })).toBe("due-soon");
  });
  it("is paid even when the payment came late", () => {
    expect(billStatus({ ...base, paidCentavos: 100_00, today: "2027-01-15" })).toBe("paid");
  });
});
```

### i18n resource file

```ts
// packages/i18n/src/resources/fil/bills.ts
export const bills = {
  title: "Bills",
  status: {
    paid: "Bayad na",
    upcoming: "Paparating",
    "due-soon": "Malapit na",
    overdue: "Lagpas na",
  },
  form: {
    title: "Magdagdag ng bill",
    firstDueOn: { label: "Unang due date" },
    save: "I-save ang bill",
  },
  pay: { action: "Itala ang bayad", saved: "Naitala ang bayad" },
  empty: { none: "Dito lalabas ang mga bill na idadagdag mo, una ang pinakamalapit." },
} as const;
```

---

## Pull Request Review Checklist

Reviewers (human or agent) check every item:

- [ ] Matches exactly one build-plan item; nothing extra.
- [ ] No hex values, default palette classes, inline styles (except calculated values), or new arbitrary values.
- [ ] Uses existing components from `ui-registry.md`; new components registered.
- [ ] One mint button per screen; no pattern from the Do Nots in `ui-rules.md`.
- [ ] Every user-facing string in i18n with `en` and `fil`.
- [ ] Shell used correctly (no page chrome inside screens).
- [ ] Data through query hooks and repositories only.
- [ ] Works with the network off.
- [ ] Amounts in centavos; calendar dates as `LocalDate`.
- [ ] Record and outbox entry in one transaction.
- [ ] New table: access rules, grants and tests in the same PR.
- [ ] Errors handled with `Result`, context-prefixed logs, human messages.
- [ ] No personal data in logs, events or URLs.
- [ ] Accessibility: labels, focus, contrast, target sizes, larger text.
- [ ] `progress-tracker.md` updated.

---

## Definition of Done (any build-plan item)

- [ ] Matches the build-plan item's UI and logic bullets, nothing more.
- [ ] Looks right at 360, 390 and 430 px wide in both languages, and at 1024 and 1440 px from Phase 11 on.
- [ ] Empty, loading and error states exist where data is involved.
- [ ] Typecheck, lint, tests and `check:deps` pass.
- [ ] `check:design` has no unexplained findings on the screens that changed.
- [ ] New components registered in `ui-registry.md`.
- [ ] `progress-tracker.md` updated (status, decisions, notes).
- [ ] No hex values, default palette classes, hard-coded strings, `any`, or bare `console.*`.
- [ ] Verified on the phone when the item touches the camera, files, notifications or the back button.
