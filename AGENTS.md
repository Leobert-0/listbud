# AGENTS.md

Instructions for any AI coding agent (and any new team member) working in the ListBud monorepo. Read this file first, every session.

<!-- BEGIN:listbud-agent-rules -->

## Do Not Assume You Know This Stack

Library APIs, conventions and file structures may differ from your training data. Verify the installed version from the package manifest and lockfile, read any documentation shipped with that version, and heed deprecation notices before writing code. Before dependencies are installed, treat the versions in the context files as planning references, not verified installations.

ListBud uses React, Vite and Capacitor, not Next.js, React Native or Tauri. Do not introduce their conventions. Follow the documentation workflow under **Skills and Documentation Tools** below.

<!-- END:listbud-agent-rules -->

---

## What ListBud Is

ListBud is a Household Expense and Bill Management System: a web app, also packaged as an Android APK, that helps a family record expenses, track monthly bills, keep photos of receipts and see what is due next. It has four parts:

1. **The app**: React, Vite and TypeScript, in the browser and on Android through Capacitor.
2. **The local store**: a database and receipt images on the device. Everything works offline.
3. **The Supabase backend**: PostgreSQL, Auth, Storage and one Edge Function. Records sync when a connection is available.
4. **Ask**: a chat box that answers questions about the household's own records, such as "When is my electricity bill due?"

**Current build target: version 1** (build-plan Phases 0 to 12). Screens come first with sample data, then local storage, then Supabase.

---

## Read Order

| When | Read |
|---|---|
| Every session | This file, then `context/progress-tracker.md` (where are we?), then the current item in `context/build-plan.md` |
| Before any product decision | `context/project-overview.md` |
| Before creating files, packages, routes, tables or dependencies | `context/architecture.md` |
| Before any UI work | `DESIGN.md`, `context/ui-rules.md`, `context/ui-tokens.md`, `context/ui-registry.md` |
| Before using any library or platform API | `context/library-docs.md` |
| Before writing any code | `context/code-standards.md` |
| After finishing an item | Update `context/progress-tracker.md` and, for components, `context/ui-registry.md` |

### Which file wins

- Product questions: `project-overview.md`.
- Technical structure: `architecture.md`.
- Visual decisions: `DESIGN.md`, as adapted in `ui-tokens.md` and `ui-rules.md`. The adaptations are listed there; nothing else departs from it.
- Library usage: `library-docs.md`.
- If two files conflict, stop, note the conflict in `progress-tracker.md` under Open Questions, and follow the file named above for that kind of question.

`DESIGN.md` is a third-party analysis of CircleCI's website from getdesign.md. Do not edit it, and keep its header lines. Use its system of colour, type and space. Do not use CircleCI's name, logo, slogans or illustrations.

---

## Session Workflow

1. Read `progress-tracker.md` and find the next unticked build-plan item.
2. Read that item in `build-plan.md` and every context section it depends on.
3. State the plan in a few lines: which files you will create or change, which components from `ui-registry.md` you will reuse.
4. For UI, load Impeccable's context first (see below). Build the **UI first with sample data**, visible in the gallery or on a screen.
5. Add the item's logic (local, sample or cloud, as the item says).
6. Run `bun run typecheck`, `bun run lint`, `bun run test`, `bun run check:deps`, and `bun run check:design` for UI.
7. Check the screen at 360, 390 and 430 px, in English and Filipino, with the network off.
8. Update `progress-tracker.md` (tick, status, decisions, notes) and `ui-registry.md`.
9. Stop. One item per session unless told otherwise.

---

## Golden Rules

### Scope and process
- Build only the current build-plan item. No extra screens, refactors or dependencies.
- Keep page-specific design requests in the affected components and their registry entries. Do not reshape global tokens or design rules around a single screen.
- UI first with sample data, then logic. Nothing invisible.
- Never install a package that is not in the approved list in `code-standards.md`. Propose it first.
- Never change category IDs, status names or the sync columns without a recorded decision.
- If the same problem persists after one corrective attempt, stop guessing. Reproduce it and find the root cause before continuing.

### Architecture
- **The device comes first.** Every save goes to the local database. No screen waits for the network.
- **Capacitor is the Android shell, not the backend.** The backend is Supabase.
- Every native capability goes through `@listbud/device` and has a mock adapter. The app must run in a desktop browser with `VITE_DEVICE_MODE=mock`.
- Repositories from `@listbud/data` are the only data access. Screens use query hooks.
- Only `@listbud/sync` talks to Supabase tables and storage. Follow the dependency graph in `architecture.md`.
- Row Level Security protects the data. A hidden button is not protection.

### Money and dates
- Amounts are whole centavos. Never a decimal, never `parseFloat`.
- Due dates are calendar dates (`LocalDate`). They never go through a time zone.
- Status, balances and totals are calculated, never stored.
- Money, date, status and sync code gets tests before it gets UI.

### Trust
- Never lose what someone typed or photographed. Conflicts keep both versions.
- No secrets in the app or in Git. The Supabase secret key and the AI key stay in Supabase.
- No names, amounts, notes or questions in logs or events.
- Ask reads and drafts. It never saves, and never shows an amount that is not in the records.
- Never commit a real receipt, account number or person's data, not even as a test.

### UI
- Tokens only. No hex values in components or default Tailwind colours.
- Cool canvas, white 16 px cards with no shadow, Inter at weight 400 for large headings, Space Grotesk for the one large amount.
- One mint pill per screen. The second action is slate.
- Bill status is always an icon, a word and a colour together, through `StatusBadge`.
- Nothing from the Do Nots in `ui-rules.md`: no card grids, no labels above headings, no side stripes, no gradient text, no sparkle icons, no donuts.
- Every string goes through `@listbud/i18n` in English and Filipino.
- Check `ui-registry.md` before building any component; update it after.

---

## Git Hygiene and Pull Requests

- `dev` is the default development branch and the base and target for development pull requests.
- `main` is reserved for releases. Do not develop on it or target it with routine PRs. Promotion from `dev` to `main` is a separate, explicitly requested task.
- Create task branches from `dev` and merge them back through PRs. Follow the branch naming and Conventional Commit rules in `context/code-standards.md`.
- One user prompt does **not** equal one commit. Commit at coherent, reviewable milestones; do not manufacture commits to meet a count or bundle unrelated changes together.
- Keep related commits for the same task in one PR, even across multiple sessions. Split PRs when the work can be reviewed separately; keep the default of one build-plan item per PR.
- Before committing, inspect the working tree and staged diff, stage only the intended files, and preserve unrelated user changes. Include relevant verification results in the PR description.
- Do not rewrite shared history or force-push `dev` or `main`. Keep secrets, signing keys and generated output out of commits.
- If a skill assumes `main` or `master` as its development or comparison base, use `dev` instead for this project.

---

## Repository Map

```
listbud/
├── AGENTS.md              ← you are here
├── DESIGN.md              ← visual reference (CircleCI analysis), not edited
├── PRODUCT.md             ← short summary for Impeccable
├── context/               ← all other context files
├── apps/
│   └── web/               ← the whole app; also holds the Capacitor android/ project
├── packages/              ← ui, domain, ledger, receipts, data, sync, device, agent, i18n, mocks
├── supabase/              ← migrations, access tests, the ask Edge Function
├── tooling/               ← shared TypeScript and Vitest config
├── infra/                 ← scripts
└── assets/brand/          ← logo files
```

---

## Commands

| Command | What it does |
|---|---|
| `bun install` | Install all workspaces |
| `bun run dev` | App in the desktop browser at `localhost:5173` with mock devices (fastest UI loop) |
| `bun run fake:cloud` | A stand-in for Supabase in memory, for accounts and sync without Docker. See `supabase/README.md` |
| `bun run android:run` | Build, install and open on a connected Android phone |
| `bun run release:android`, `bun run release:web` | Build what people get: the signed APK, or the files of the browser version. See `README.md` |
| `bun run typecheck` | TypeScript across the monorepo |
| `bun run lint` | Biome lint and format check |
| `bun run test` | Vitest across the monorepo |
| `bun run e2e` | Playwright flows without a network, on a build |
| `bun run check:deps` | Enforce the package dependency graph |
| `bun run check:secrets` | Fail when a file has a key that must stay secret |
| `bun run check:design` | Impeccable's detector on the running app |
| `bun run screenshots` | Playwright screenshot set |
| `bunx supabase start` | Local Supabase in Docker (from Phase 8) |
| `bunx supabase db reset` | Rebuild the **local** database from the migrations |

Environment variables are listed in `architecture.md`. `VITE_` variables are public; never put secrets in them.

---

## Skills and Documentation Tools

- Before using a third-party library, read the relevant installed skill's `SKILL.md` when one exists, then the relevant section of `context/library-docs.md`. A skill is not a substitute for version-matched documentation.
- For library, framework, SDK, API, CLI or cloud-service questions, use Context7 even when the API seems familiar: resolve with `npx ctx7@latest library <name> "<specific question>"`, then fetch with `npx ctx7@latest docs <libraryId> "<specific concept>"`. Resolve first unless the user supplied an ID. Limit each question to three commands and keep credentials out of queries.
- On DNS or network failures, retry outside the sandbox where the environment permits; on quota errors, report the limitation. Do not silently substitute training knowledge.
- Use skills selectively for the task. Project scope, architecture and `DESIGN.md` take precedence over generic skill defaults, including palettes, fonts, motion, dependencies and suggested directory layouts. Keep durable project state in the existing `context/` files; skill output must not become a competing source of truth.

### Impeccable (required for UI work when installed)

Impeccable keeps screens from looking like generic AI output. Use it on every item that has a **UI** line.

1. Install once, in item 02: `npx impeccable install`. Accept the design hook if your tool supports it.
2. At the start of a UI session, let it load context for the file you will change. It reads `PRODUCT.md` and `DESIGN.md` from the root.
3. Read its craft floor before the first edit. ListBud is an **Operate** surface: precision and restraint.
4. After building: `bun run check:design`. Fix findings, or record an exception with a reason.
5. Before ticking the item: `/impeccable polish` on the finished screen.
6. Never let it replace `DESIGN.md`, pick new fonts or colours, or start a new visual direction. Those are settled.

If it is not installed, say so in the progress notes, follow the Do Nots in `ui-rules.md`, and check every screen by eye.

### Other Local Skills

Skills live under `.agents/skills/`. These are the useful ones for this project, if your setup has them. Check the folder first; do not assume.

| Skill | When to use |
|---|---|
| `/impeccable` | Design, refine, audit or polish UI within `DESIGN.md` and the current item. |
| `/architect` | Before a complex feature or an unresolved architectural decision. |
| `/scope` | When explicitly planning or revising product scope; reconcile with the existing build plan. |
| `/develop` | Implement the current item from an agreed design or specification. |
| `/debug` | Reproduce and fix a bug's root cause, including after one failed correction. |
| `/test` | Add meaningful tests for a feature or regression. |
| `/check verify` | Verify implemented behaviour against acceptance criteria before a demo or merge. |
| `/check review` | Review the code before a PR. |
| `/document` | Write PR descriptions, changelogs and release notes. |
| `/sync` | Reconcile documentation after a completed change, around merge. This is the skill, not the app's sync. |
| `/vercel-react-best-practices` | Apply relevant React performance guidance; skip Next.js-only rules. |
| `/web-design-guidelines` | Review UI accessibility, usability and web interface compliance. |

Do not use skills that bring their own visual style (brutalist, editorial, "taste" or brand-kit skills). They compete with `DESIGN.md`.

---

## Environment Notes

- **Node.js 24 or newer** is required by the Capacitor CLI, even though Bun runs the scripts.
- **Cloud workspace:** usually no Android SDK. Use browser mode for UI work and screenshots there.
- **Developer machines:** Android Studio 2026.1.4 or newer for the APK; Docker for the local Supabase stack.
- After `cap add android`, set `android:allowBackup="false"` again. See `library-docs.md`.
- Supabase CLI v3 commands work on the local database unless you add `--remote`. Never run `db reset --remote` on a project with real data.

---

## When Unsure

- Unsure what to build: re-read the build-plan item; if still unclear, add an Open Question to `progress-tracker.md` and choose the smallest reasonable interpretation.
- Unsure about a money or date rule: do not invent one. Use the rule in `project-overview.md` or `architecture.md`, write the test, and add a note.
- Unsure about a library API: check `library-docs.md`, then the official docs for the installed version.
- Unsure about a visual detail: `ui-rules.md`, then `DESIGN.md`, then the closest built component in `ui-registry.md`.
- Unsure whether something could lose or expose a family's data: stop and ask.
