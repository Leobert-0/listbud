# Library Docs

How to use every library and platform API in ListBud correctly. Training data goes stale quickly for Capacitor, Supabase, Tailwind v4, Vite and Zod. This file records the patterns this project uses and the traps already found.

---

## Authority Order

When information conflicts, trust sources in this order:

1. **Documentation tools available in the session** (MCP documentation servers, if configured) for the exact installed version.
2. **Skills listed in `AGENTS.md`.**
3. **This file.**
4. **Official documentation websites** (links in each section).
5. **Training knowledge.** Use only when nothing above covers the question, and say so in the progress notes.

If this file is wrong because a library changed, fix this file in the same change and record it in `progress-tracker.md`.

---

## Before Using Any Library

1. Check the installed version in the workspace `package.json` and compare with the table below.
2. Read the relevant section here.
3. If the API you need is not covered, read the official docs for that version before writing code. Packages also ship type definitions and a README in `node_modules`.
4. Never copy code from a blog post for a different major version. Common traps: Tailwind v3, Capacitor before v8 (`Camera.getPhoto`), Zod v3, XState v4, React Router, Supabase `anon` keys.
5. Add any new pattern you establish to this file.

---

## Versions

The newest versions on npm on 25 December 2026. Pin exact versions when an item installs them and record them in `progress-tracker.md`. Do not upgrade a major version during version 1 without a recorded decision.

| Package | Version seen | Notes |
|---|---|---|
| Node.js | 24 or newer | The Capacitor CLI refuses to run on older versions |
| Bun | 1.4.5 | Package manager and script runner |
| `react`, `react-dom` | 19.3.1 | |
| `vite` | 8.4.6 | |
| `@vitejs/plugin-react` | 6.4.0 | |
| `vite-plugin-pwa` | 2.0.0 | Supports Vite 8 |
| `tailwindcss`, `@tailwindcss/vite` | 4.3.5 | CSS-first config |
| `typescript` | 7.1.2 | The samples in these files were type-checked with it |
| `zod` | 4.6.7 | Zod 4 API |
| `@tanstack/react-router` | 1.172.1 | |
| `@tanstack/router-plugin` | 1.170.3 | |
| `@tanstack/react-query` | 5.108.9 | |
| `xstate`, `@xstate/react` | 5.33.5, 6.1.0 | v5 API only |
| `zustand` | 5.1.1 | |
| `dexie`, `dexie-react-hooks` | 4.4.7, 4.4.0 | |
| `fake-indexeddb` | 6.2.9 | Tests only |
| `@capacitor/core`, `cli`, `android` | 9.2.1 | |
| `@capacitor/camera` | 9.0.2 | |
| `@capacitor/filesystem` | 9.0.0 | |
| `@capacitor/local-notifications` | 9.0.1 | |
| `@capacitor/network`, `preferences`, `app`, `share` | 9.0.3 | |
| `@capacitor/haptics`, `keyboard` | 9.0.0 | |
| `@supabase/supabase-js` | 2.121.0 | |
| `supabase` (CLI) | 3.8.0 | Commands changed in v3; see Supabase below |
| `motion` | 15.0.3 | Import from `motion/react` |
| `recharts` | 3.11.3 | |
| `lucide-react` | 1.96.0 | |
| `shadcn` (CLI) | 4.24.1 | Run with `bunx --bun shadcn@latest` |
| `vaul`, `sonner` | 1.1.2, 2.0.8 | vaul leaves focus outside the sheet unless `autoFocus` is set. sonner sets its own font: toasts need `font-sans` |
| `radix-ui` | 1.9.1 | One package for every Radix primitive |
| `react-hook-form`, `@hookform/resolvers` | 7.94.0, 7.0.29 | |
| `i18next`, `react-i18next` | 27.2.16, 18.0.4 | |
| `clsx`, `tailwind-merge`, `class-variance-authority` | 2.1.1, 3.7.3, 0.7.1 | |
| `ulid`, `date-fns` | 3.0.2, 4.4.0 | |
| `@fontsource-variable/inter`, `@fontsource-variable/space-grotesk`, `@fontsource/space-mono` | 5.3.2, 5.3.1, 5.3.1 | |
| `turbo` | 2.11.17 | |
| `@biomejs/biome` | 2.6.12 | |
| `vitest` | 5.1.2 | |
| `@testing-library/react`, `jsdom` | 16.3.3, 31.3.0 | |
| `@playwright/test` | 1.66.1 | |
| `@electric-sql/pglite` | newest | PostgreSQL inside Vitest, for access rule tests |
| `impeccable` (CLI) | 4.13.20 | Run with `npx`, not a dependency |

---

## Bun Workspaces and Turborepo

### Root `package.json`

```json
{
  "name": "listbud",
  "private": true,
  "packageManager": "bun@1.4.5",
  "engines": { "node": ">=24" },
  "workspaces": ["apps/*", "packages/*", "tooling/*"],
  "scripts": {
    "dev": "turbo run dev --filter=@listbud/web",
    "build": "turbo run build",
    "android:sync": "bun run --cwd apps/web build:android && bun run --cwd apps/web cap sync android",
    "android:run": "bun run android:sync && bun run --cwd apps/web cap run android",
    "typecheck": "turbo run typecheck",
    "test": "turbo run test",
    "lint": "biome check .",
    "format": "biome check --write .",
    "check:deps": "bun infra/scripts/check-deps.ts",
    "check:design": "npx impeccable detect http://localhost:5173",
    "screenshots": "bun run --cwd apps/web playwright test tests/screenshots"
  },
  "devDependencies": {
    "turbo": "2.11.17",
    "@biomejs/biome": "2.6.12",
    "typescript": "7.1.2"
  }
}
```

`apps/web/package.json` has `"build": "vite build"`, `"build:android": "vite build --mode android"` and `"cap": "cap"`.

### `turbo.json`

```json
{
  "$schema": "https://turborepo.com/schema.json",
  "tasks": {
    "dev": { "persistent": true, "cache": false },
    "build": { "dependsOn": ["^build"], "outputs": ["dist/**"], "env": ["VITE_*"] },
    "typecheck": { "dependsOn": ["^typecheck"] },
    "test": { "dependsOn": ["^typecheck"], "outputs": ["coverage/**"] }
  }
}
```

`env` matters. Without it, Turborepo can reuse a build made with different `VITE_` values.

### Internal package `package.json` (example)

```json
{
  "name": "@listbud/ledger",
  "private": true,
  "type": "module",
  "exports": { ".": "./src/index.ts" },
  "scripts": { "typecheck": "tsc --noEmit", "test": "vitest run" },
  "dependencies": { "@listbud/domain": "workspace:*" },
  "devDependencies": {
    "@listbud/tsconfig": "workspace:*",
    "@listbud/vitest-config": "workspace:*"
  }
}
```

### TypeScript base config (`tooling/typescript/base.json`)

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "noEmit": true
  }
}
```

The app adds `"paths": { "@/*": ["./src/*"] }` and `"types": ["vite/client"]`.

---

## Vite

```ts
// apps/web/vite.config.ts
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(({ mode }) => ({
  plugins: [
    tanstackRouter({ target: "react", autoCodeSplitting: true }), // must come before react()
    react(),
    tailwindcss(),
    VitePWA({
      disable: mode === "android", // the APK already contains every file
      registerType: "prompt",
      manifest: {
        name: "ListBud",
        short_name: "ListBud",
        display: "standalone",
        theme_color: "#1c273a",
        background_color: "#f4f6f9",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,woff2,png,svg}"],
        navigateFallback: "/index.html",
      },
    }),
  ],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: { port: 5173, strictPort: true },
  build: { target: "es2022" },
}));
```

- `bun run dev` runs the app in the browser. This is the fastest loop for UI work.
- `vite build` makes the browser version with a service worker. `vite build --mode android` makes the version that goes into the APK, without one.
- `registerType: "prompt"` shows "A new version is ready" instead of reloading while someone is typing. `virtual:pwa-register/react` gives the hook.
- `theme_color` and `background_color` repeat the `navy` and `canvas` tokens, because the manifest is read before any CSS. They are the only hex values outside `tokens.css`.
- `index.html` needs `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`. Without `viewport-fit=cover`, the safe-area values are zero.

---

## Capacitor 9

Docs: https://capacitorjs.com/docs

### Setup

```bash
# inside apps/web, after the Vite app builds
bun add @capacitor/core @capacitor/camera @capacitor/filesystem @capacitor/local-notifications \
  @capacitor/network @capacitor/preferences @capacitor/app @capacitor/share @capacitor/haptics @capacitor/keyboard
bun add -d @capacitor/cli
bun add @capacitor/android
bun run build:android
bunx cap add android          # creates apps/web/android, which is committed
bunx cap sync android         # after every web build or plugin change
bunx cap run android          # build, install and open on a connected phone
bunx cap open android         # open in Android Studio
```

Requirements: Node 24 or newer, Android Studio 2026.1.4 or newer (it brings the right JDK), and an Android SDK of API 26 or higher. From a terminal, Gradle needs `ANDROID_HOME`, and `JAVA_HOME` pointing at a **JDK 21**; the plugins do not build with 17 or 24 alone. Plugins must be listed in `apps/web/package.json`, because `cap sync` only looks there, and in `packages/device/package.json`, which imports them. The generated project targets API 37 and runs on Android 8 (API 26) and newer.

### `capacitor.config.ts`

```ts
// apps/web/capacitor.config.ts
import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.listbud.app",          // placeholder until the team picks the final one
  appName: "ListBud",
  webDir: "dist",
  plugins: {
    LocalNotifications: { smallIcon: "ic_stat_listbud", iconColor: "#1c273a" },
  },
};

export default config;
```

The app ID cannot change after the app is in the Play Store. Decide before item 65.

Live reload on a phone connected by USB: start `bun run dev`, then `bunx cap run android --url http://localhost:5173 --forwardPorts 5173:5173`. Capacitor 9 has no `--live-reload` flag; older guides use it. Never commit a `server.url`; an APK built with one opens your computer instead of the app.

### Android manifest (`android/app/src/main/AndroidManifest.xml`)

`cap add android` creates the file with only the `INTERNET` permission and `android:allowBackup="true"`. Change this:

```xml
<application
    android:allowBackup="false"
    ... >
```

With `true`, Android copies the app's data, including household records, into the person's Google backup.

- **Camera:** no permission is needed while `saveToGallery` is `false`.
- **Notifications:** the plugin's own manifest adds `POST_NOTIFICATIONS` and `RECEIVE_BOOT_COMPLETED`. Do not add them again.
- **Exact alarms:** not requested. A reminder a few minutes late is fine, and the permission needs a reason in the Play Store review. The notifications plugin (9.0.1) adds `SCHEDULE_EXACT_ALARM` in its own manifest, so ours takes it out with `tools:node="remove"`. Check the built APK after a plugin update: `aapt2 dump badging app-debug.apk`.
- **Photo picker on older phones:** add the `ModuleDependencies` service from the camera plugin's README, so Google Play installs the picker on Android 8 to 10. Without it, the phone's file browser opens instead.

### Safe areas and system bars

Capacitor 9 handles these in its core. The default (`SystemBars.insetsHandling: "native"`) gives correct `env(safe-area-inset-*)` values on WebView 140 and newer. On older versions it adds the padding itself and the values are zero. Our CSS adds `env()` values to its own padding, so both cases look right. `@capacitor/status-bar` is not needed. Use `SystemBars.setStyle()` for light icons on `PhotoShell`.

### Camera

```ts
// packages/device/src/camera/capturePhoto.ts
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import { err, ok, type Result } from "@listbud/domain";

export type PickedImage = { blob: Blob };

export async function takeReceiptPhoto(): Promise<Result<PickedImage>> {
  try {
    // Deprecated, but takePhoto loses the photo when Android closes the app behind the camera
    const photo = await Camera.getPhoto({
      source: CameraSource.Camera,
      resultType: CameraResultType.Uri,
      quality: 90,
      saveToGallery: false,
      webUseInput: true,
    });
    return await toBlob(photo.webPath, "[device/camera.take]");
  } catch (cause) {
    return cameraError(cause, "[device/camera.take]");
  }
}

export async function chooseReceiptPhoto(): Promise<Result<PickedImage>> {
  try {
    const { results } = await Camera.chooseFromGallery({ quality: 90 });
    return await toBlob(results[0]?.webPath, "[device/camera.choose]");
  } catch (cause) {
    return cameraError(cause, "[device/camera.choose]");
  }
}

/** webPath works in both the browser and the Android WebView, so one code path covers both. */
async function toBlob(webPath: string | undefined, context: string): Promise<Result<PickedImage>> {
  if (!webPath) return err({ code: "not-found", messageKey: "errors:camera.noPhoto", context });
  const response = await fetch(webPath);
  return ok({ blob: await response.blob() });
}

const CANCELLED_CODE = "OS-PLUG-CAMR-0020"; // from the photo picker
const CANCELLED_MESSAGE = "User cancelled photos app"; // getPhoto and the browser send no code

/** Closing the camera or the picker is not a failure, so the screen shows nothing for "cancelled". */
function cameraError(cause: unknown, context: string): Result<PickedImage> {
  const code = cause instanceof Error && "code" in cause ? String(cause.code) : "";
  const message = cause instanceof Error ? cause.message : "";
  if (code === CANCELLED_CODE || message === CANCELLED_MESSAGE)
    return err({ code: "cancelled", messageKey: "errors:camera.cancelled", cause, context });
  return err({ code: "device-unavailable", messageKey: "errors:camera.unavailable", cause, context });
}
```

- **Take photos with `getPhoto`, although it is deprecated.** Its replacement, `takePhoto` (camera 9.0.2), keeps the pending call in memory only. If Android closes the app while the camera is open, the photo is lost and `appRestoredResult` never fires. This was seen on a phone in item 04, and is open upstream as ionic-team/capacitor-camera issue 53. `getPhoto` goes away in a later major version, so before upgrading, repeat the test: open the camera, run `adb shell am kill com.listbud.app`, take the photo, and see whether it comes back.
- `chooseFromGallery` replaced `pickImages`. It has the same limit, but a chosen photo is still in the gallery, so the person only chooses it again.
- In a browser, `getPhoto` uses a file input unless PWA Elements is installed. We do not install it, and `webUseInput: true` stops the plugin from looking for it and logging a warning.
- Closing the camera or the picker without a photo arrives as an error: the picker on Android sends a code, while the camera and the browser send only the text "User cancelled photos app". The wrapper turns it into `cancelled`, and the screen shows nothing.
- Android may close the app while the camera is open. Listen for the result once, at startup:

```ts
import { App } from "@capacitor/app";

App.addListener("appRestoredResult", (event) => {
  if (event.pluginId === "Camera" && event.success) openReviewWith(event.data);
});
```

### Filesystem

```ts
// packages/device/src/files/nativeFileStore.ts
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";

const pathFor = (id: string) => `receipts/${id}.jpg`;

export const nativeFileStore = {
  async put(id: string, blob: Blob): Promise<void> {
    await Filesystem.writeFile({
      path: pathFor(id),
      directory: Directory.Data, // private to the app, removed on uninstall
      data: await toBase64(blob),
      recursive: true,
    });
  },
  /** A URL an <img> can load inside the WebView. */
  async url(id: string): Promise<string> {
    const { uri } = await Filesystem.getUri({ path: pathFor(id), directory: Directory.Data });
    return Capacitor.convertFileSrc(uri);
  },
  async delete(id: string): Promise<void> {
    await Filesystem.deleteFile({ path: pathFor(id), directory: Directory.Data });
  },
};

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.readAsDataURL(blob);
  });
}
```

- `Directory.Data` needs no permission. `Directory.Documents` does on older phones; do not use it for receipts.
- `writeFile` takes base64 for binary data and has a size cost of one third in memory. Shrink the photo first.
- Show files with `Capacitor.convertFileSrc()`, never by reading them back as base64.

### Local notifications

```ts
// packages/device/src/notifications/scheduleReminders.ts
import { LocalNotifications } from "@capacitor/local-notifications";

export type PlannedReminder = { id: number; title: string; body: string; fireAt: Date; billPeriodId: string };

export async function canNotify(): Promise<boolean> {
  const current = await LocalNotifications.checkPermissions();
  if (current.display === "granted") return true;
  const asked = await LocalNotifications.requestPermissions();
  return asked.display === "granted";
}

/** Replaces everything that is scheduled, so a paid or deleted bill can never leave a reminder behind. */
export async function replaceScheduled(reminders: readonly PlannedReminder[]): Promise<void> {
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length > 0) {
    await LocalNotifications.cancel({ notifications: pending.notifications.map(({ id }) => ({ id })) });
  }
  if (reminders.length === 0) return;
  await LocalNotifications.schedule({
    notifications: reminders.map((reminder) => ({
      id: reminder.id, // must be a 32-bit integer; use the numeric key of the reminders table
      title: reminder.title,
      body: reminder.body,
      schedule: { at: reminder.fireAt, allowWhileIdle: true },
      isExactNotification: false, // the default, true, opens Android's alarm settings
      extra: { billPeriodId: reminder.billPeriodId },
    })),
  });
}
```

- Android 13 and newer ask for permission. Ask when the first bill is saved, after a line that explains why, not at first launch.
- Set `isExactNotification: false` on every notification. The default is `true`, and without the exact-alarm permission `schedule()` then opens Android's "Alarms & reminders" settings page.
- IDs must be 32-bit integers. ULIDs do not fit, so use the numeric key of the `reminders` table.
- `allowWhileIdle` lets a reminder arrive while the phone sleeps, at most once every 9 minutes per app. All reminders are at the same time of day, so put bills due on the same date into one notification when there are more than two.
- Some phone makers stop background work aggressively. Test on a real phone overnight, not on the emulator.
- Tap: `LocalNotifications.addListener("localNotificationActionPerformed", ...)` gives back `extra`.

### Network

`Network.getStatus()` and the `networkStatusChange` event say whether the phone has a connection, not whether Supabase answers. Use them to start a sync and to choose the wording. Let request errors decide everything else.

### Preferences

Small values only: language, text size, the session, the last household. It is not a database. Values survive when Android clears web storage.

---

## Dexie (IndexedDB)

Docs: https://dexie.org/docs

```ts
// packages/data/src/db.ts
import type {
  Bill,
  BillPeriod,
  Budget,
  CategoryPreference,
  Conversation,
  CustomCategory,
  Expense,
  Household,
  Member,
  OutboxEntry,
  Payment,
  Receipt,
  Reminder,
  SyncConflict,
} from "@listbud/domain";
import Dexie, { type Table } from "dexie";

/** Only a browser keeps receipt images here. On Android they are files. */
export type StoredFile = { id: string; blob: Blob };
/** Small facts about this device, such as which household is open. */
export type SyncStateRow = { key: string; value: string };

/** Every ID is made by the app and never by the database, so Dexie's EntityTable is not used: it makes the ID optional. */
export type ListBudDb = Dexie & {
  households: Table<Household, string>;
  members: Table<Member, [householdId: string, userId: string]>;
  bills: Table<Bill, string>;
  billPeriods: Table<BillPeriod, string>;
  payments: Table<Payment, string>;
  expenses: Table<Expense, string>;
  receipts: Table<Receipt, string>;
  customCategories: Table<CustomCategory, string>;
  categoryPreferences: Table<CategoryPreference, [householdId: string, builtInId: string]>;
  budgets: Table<Budget, string>;
  files: Table<StoredFile, string>;
  reminders: Table<Reminder, number>;
  conversations: Table<Conversation, string>;
  outbox: Table<OutboxEntry, string>;
  conflicts: Table<SyncConflict, string>;
  syncState: Table<SyncStateRow, string>;
};

export function openDb(name = "listbud"): ListBudDb {
  const db = new Dexie(name) as ListBudDb;
  // List only the fields you query by. Everything else is stored without being indexed.
  // Once a version has shipped, never edit it: add db.version(n).
  db.version(1).stores({
    households: "id",
    members: "[householdId+userId], householdId",
    bills: "id, householdId",
    billPeriods: "id, billId, [householdId+dueOn]",
    payments: "id, billPeriodId, [householdId+paidOn]",
    expenses: "id, [householdId+spentOn]",
    receipts: "id, householdId, uploadStatus",
    customCategories: "id, householdId",
    categoryPreferences: "[householdId+builtInId], householdId",
    budgets: "id, householdId",
    files: "id",
    reminders: "id, fireAt",
    conversations: "id",
    outbox: "id, [entity+entityId], createdAt",
    conflicts: "id, createdAt",
    syncState: "key",
  });
  return db;
}
```

- Index only what you query by. Compound indexes such as `[householdId+dueOn]` make "this household, this month" fast:

```ts
await db.billPeriods
  .where("[householdId+dueOn]")
  .between([householdId, "2026-12-01"], [householdId, "2026-12-31"], true, true)
  .toArray();
```

- Inside `db.transaction(...)`, only await Dexie calls. Awaiting `fetch` or a file write ends the transaction.
- A schema change is a new `db.version(n)` with `.upgrade()` when data must change. Never edit a version that has shipped.
- `null` and `undefined` are not indexed. `where("deletedAt").equals(null)` throws. Filter deleted records in code.
- Ask for persistent storage once: `await navigator.storage?.persist()`. A browser that says yes keeps the database when space is low. The Android WebView said no in item 25, so on Android this protects nothing. `system.keepRecords()` in `@listbud/device` asks. Show the result in Settings.
- `vite preview` runs once per project. A second one on another port stops with "Found another Vite preview process".
- In tests, import `fake-indexeddb/auto` first and open each database with its own name.

---

## Supabase

Docs: https://supabase.com/docs

### Keys

- The app uses the **publishable** key (`sb_publishable_...`). It is safe to ship because Row Level Security decides what it can do.
- The **secret** key (`sb_secret_...`) ignores Row Level Security. It stays inside Supabase.
- The older `anon` and `service_role` keys are being retired. Do not use them in a new project, and be careful with tutorials that do.

### Client

```ts
// apps/web/src/lib/supabase.ts

import { Preferences } from "@capacitor/preferences";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** null means the app runs in device-only mode. */
export const supabase: SupabaseClient | null =
  url && key
    ? createClient(url, key, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
          storage: {
            getItem: async (name) => (await Preferences.get({ key: name })).value,
            setItem: async (name, value) => Preferences.set({ key: name, value }),
            removeItem: async (name) => Preferences.remove({ key: name }),
          },
        },
      })
    : null;
```

Create the client once, in the app, and pass it to `@listbud/sync` and to `RemoteBrain`. Generated types: `supabase gen types > packages/sync/src/database.types.ts`, then `createClient<Database>(...)`.

### Command line (v3)

```bash
bunx supabase init
bunx supabase start                    # local stack in Docker; prints the URL and keys
bunx supabase migration new expenses
bunx supabase db reset                 # local: rebuild from every migration
bunx supabase gen types > packages/sync/src/database.types.ts
bunx supabase functions serve ask
bunx supabase link --project-ref <ref>
bunx supabase db push --remote         # apply migrations to the linked project
bunx supabase functions deploy ask
bunx supabase secrets set LLM_API_KEY=...
```

In version 3, `db push`, `db reset` and `gen types` work on the **local** database unless you add `--remote`. Older guides assume the opposite for `db push`. Never run `db reset --remote` on a project with real data; it erases it.

### Row Level Security

- Turn it on in the same migration that creates the table. A table in `public` without it can be read by anyone who has the publishable key, as soon as it has a grant.
- Write policies `to authenticated` and give the table grants (`grant select, insert, update`). Both are needed.
- Read membership through a `security definer` function in a `private` schema. A policy on `household_members` that reads `household_members` directly calls itself forever.
- Every `security definer` function has `set search_path = ''` and full table names.
- Wrap function calls in `(select ...)`, so PostgreSQL can reuse the result.
- An update that is not allowed returns zero rows, not an error. The sync code treats zero rows as "conflict or no access" and checks which.

### Auth

- Email and password. Turn email confirmation off for local development only.
- **Set up custom SMTP before anyone outside the team signs up.** The built-in sender delivers only to addresses of the project's own team, at 2 messages an hour. Everyone else gets "Email address not authorized".
- Use asymmetric JWT signing keys. The Edge Function check needs them; a project that still signs with the old shared secret gets a 401. Check this in the project's JWT settings in item 43.
- `onAuthStateChange` must not await other Supabase calls inside its callback. Set state there and do the work outside.
- A person who has been offline for days still has a session on the device. The app keeps working locally; the next request refreshes it or asks them to sign in again. Never clear local data because a refresh failed.

### Storage

```ts
// packages/sync/src/uploadReceipt.ts
import type { SupabaseClient } from "@supabase/supabase-js";

/** Safe to repeat: a file that is already there means an earlier attempt worked. */
export async function uploadReceipt(supabase: SupabaseClient, path: string, image: Blob): Promise<void> {
  const { error } = await supabase.storage
    .from("receipts")
    .upload(path, image, { contentType: image.type, upsert: false });
  if (error && error.statusCode !== "409") throw error;
}
```

- `upsert: false` needs only an insert policy. `upsert: true` also needs select and update.
- The bucket is private. Show images with `createSignedUrl(path, 3600)` and then keep the file on the device, so it is fetched once.

### Reading changes

```ts
// packages/sync/src/pullTable.ts
import type { SupabaseClient } from "@supabase/supabase-js";

const PULL_PAGE_SIZE = 500;

export async function pullTable<Row extends { id: string; updated_at: string }>(
  supabase: SupabaseClient,
  table: string,
  householdId: string,
  since: string,
  applyPage: (rows: Row[]) => Promise<void>,
): Promise<string> {
  let cursor = since;
  for (let page = 0; ; page += 1) {
    const from = page * PULL_PAGE_SIZE;
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .eq("household_id", householdId)
      .gt("updated_at", since)
      .order("updated_at")
      .order("id")
      .range(from, from + PULL_PAGE_SIZE - 1);
    if (error) throw error;
    const rows = data as Row[];
    if (rows.length > 0) await applyPage(rows); // skips records that still have a waiting edit
    cursor = rows.at(-1)?.updated_at ?? cursor;
    if (rows.length < PULL_PAGE_SIZE) return cursor;
  }
}
```

The API returns at most 1,000 rows by default, so always page. `since` is the saved cursor minus two minutes.

### Edge Function

```ts
// supabase/functions/ask/index.ts
import { withSupabase } from "npm:@supabase/server@1";
import { askRequestSchema } from "./schemas.ts";
import { askModel } from "./provider.ts";

export default {
  fetch: withSupabase({ auth: "user" }, async (request, ctx) => {
    const parsed = askRequestSchema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ error: "invalid-request" }, { status: 400 });

    const { data: allowed } = await ctx.supabase.rpc("use_ask_quota");
    if (!allowed) return Response.json({ error: "daily-limit" }, { status: 429 });

    const reply = await askModel(parsed.data, AbortSignal.timeout(20_000));
    return Response.json(reply); // { kind: "lookups", calls } or { kind: "answer", answer }
  }),
};
```

This outline follows the Supabase guide for functions that need a signed-in user. It has not been run; check it against the guide in item 54.

- `ctx.supabase` obeys the caller's access rules. `ctx.supabaseAdmin` does not; this function never uses it.
- Leave `verify_jwt` at its default of `true`.
- Call it with `supabase.functions.invoke("ask", { body })`. The session is added for you.
- The function logs the status and the time it took, never the question or the answer.

```sql
-- supabase/migrations/0006_ask_usage.sql
create table public.ask_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  calls integer not null default 0,
  primary key (user_id, day)
);
alter table public.ask_usage enable row level security; -- no policies: only the function below touches it

create function public.use_ask_quota() returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := (select auth.uid());
  daily_limit constant integer := 100;
  allowed boolean;
begin
  if caller is null then
    return false;
  end if;
  insert into public.ask_usage as usage (user_id, day, calls)
    values (caller, (now() at time zone 'Asia/Manila')::date, 1)
    on conflict (user_id, day) do update set calls = usage.calls + 1 where usage.calls < daily_limit
    returning true into allowed;
  return coalesce(allowed, false);
end
$$;
revoke execute on function public.use_ask_quota() from public, anon;
grant execute on function public.use_ask_quota() to authenticated;
```

---

## AI Provider for Ask

The provider is an open question in `progress-tracker.md`. Whatever is chosen:

- One file knows about it: `supabase/functions/ask/provider.ts`.
- It must support tool calls and structured JSON output. Build the tool definitions from the Zod schemas with `z.toJSONSchema()`.
- Read the provider's current documentation before writing the call. Model names and parameters change often.
- Set a low limit on output length, and a time limit.
- Choose a plan where the provider does not train on the data, and name the provider in the privacy notice.

---

## Tailwind CSS v4

Docs: https://tailwindcss.com/docs

- No `tailwind.config.ts`. Tokens live in `@theme` (see `ui-tokens.md`).
- Vite integration through `@tailwindcss/vite`; no PostCSS config.
- In a monorepo, declare `@source` paths for workspace packages that contain classes.
- `--color-*: initial` inside `@theme` removes the default palette.
- Text tokens carry line height and weight: `--text-heading-md--line-height`, `--text-heading-md--font-weight`.
- `@theme static` keeps every token in the CSS, so charts can read ones no class uses.
- **`@apply` works with utilities only.** `@apply hl-button` fails with "Cannot apply unknown utility class". Group the selectors instead, as in `globals.css`.
- Opacity works on tokens: `border-badge-cream-ink/30`.
- v3 habits to avoid: `@tailwind base`, `theme.extend`, `ring` meaning 3 px.

---

## shadcn/ui in the Monorepo

Docs: https://ui.shadcn.com/docs/monorepo

- Primitives are generated into `packages/ui` with its own `components.json`:

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "new-york",
  "rsc": false,
  "tsx": true,
  "tailwind": { "config": "", "css": "src/styles/globals.css", "baseColor": "neutral", "cssVariables": true },
  "iconLibrary": "lucide",
  "aliases": {
    "components": "@listbud/ui/primitives",
    "ui": "@listbud/ui/primitives",
    "utils": "@listbud/ui/lib/cn",
    "hooks": "@listbud/ui/hooks",
    "lib": "@listbud/ui/lib"
  }
}
```

- Run from `packages/ui`: `bunx --bun shadcn@latest add button dialog drawer input textarea label checkbox switch select dropdown-menu tooltip skeleton sonner`.
- Do not let the CLI install anything. Run it with `--dry-run --view`, copy the source, and install by hand. Version 4.24.1 also wants `cn` (shadcn's replacement for clsx and tailwind-merge) and `next-themes`. We use our own `lib/cn`, which knows our type sizes, and there is no dark theme.
- `packages/ui/tsconfig.json` maps `@listbud/ui/*` to `./src/*`. Without it the CLI cannot resolve its aliases.
- The generated `animate-in` classes need a package we do not have. Remove them; movement comes from `lib/motion.ts`.
- If the CLI writes colour variables into `globals.css`, delete them. Our alias layer already defines them.
- Restyle every generated file to the recipes in `ui-tokens.md`. A default shadcn look is the most recognisable sign of an unfinished screen.

---

## Impeccable

Source: https://github.com/pbakaus/impeccable (Apache 2.0). Site: https://impeccable.style

- Install for the project's coding tools: `npx impeccable install`. Accept the design hook if your tool supports it. It checks UI files after each edit.
- Hooks run on their own, outside the agent's approval prompts. Read what was installed before you use it unattended.
- It reads `PRODUCT.md` and `DESIGN.md` from the root. `DESIGN.md` is the CircleCI analysis; do not let `document` or `init` overwrite it.
- Check a running page: `npx impeccable detect http://localhost:5173`. Exit code 0 means no findings, 2 means findings. Scanning source files only runs part of the rules, so scan the page.
- Record exceptions with a reason: `npx impeccable ignores add-value overused-font Inter --reason "Chosen in DESIGN.md"`.
- Telemetry is a choice: `npx impeccable telemetry off`.

---

## Motion

Docs: https://motion.dev

```tsx
import { AnimatePresence, motion } from "motion/react";
import { transition } from "@listbud/ui/lib/motion";

<AnimatePresence initial={false} mode="wait">
  <motion.span key={status} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={transition.base} />
</AnimatePresence>
```

- Import from `motion/react`, never `framer-motion`.
- `initial={false}` stops animations when a screen loads.
- Use `useReducedMotion()` from `@listbud/ui`, not the one from `motion/react`. Ours also follows the setting in the app.
- Our cascade layers lose to the CSS that vaul and sonner add. `base.css` sets their times with `:where(...)` and `!important`, before the reduced-motion rules.
- With Radix, the closing animation needs a different `@keyframes` name than the opening one. With the same name, reversed, the element disappears at once.
- CSS transitions are enough for press, hover and colour. Use Motion for things that enter, leave or move in a list.

---

## TanStack Router

Docs: https://tanstack.com/router

- File-based routes in `apps/web/src/routes`; the Vite plugin generates `routeTree.gen.ts` (committed, never edited by hand).
- Pathless layout routes start with `_` (`_tabs.tsx`).
- Search params are validated with Zod through `validateSearch`. Filters and the selected month live there, so back and links work.
- `useBlocker` guards forms with unsaved changes.
- Android back: `App.addListener("backButton", ...)` closes an open sheet, else calls `router.history.back()`, else leaves the app from Home.
- The app opens at `/` in the WebView, so normal browser history works. The web host must send unknown paths to `index.html`.

---

## TanStack Query

```ts
// apps/web/src/lib/queries.ts
export const queryKeys = {
  bills: {
    all: ["bills"] as const,
    detail: (id: string) => ["bills", "detail", id] as const,
    due: (month: string) => ["bills", "due", month] as const,
  },
  expenses: {
    all: ["expenses"] as const,
    list: (filter: ExpenseFilter) => ["expenses", "list", filter] as const,
  },
  ledger: { all: ["ledger"] as const, month: (month: string) => ["ledger", month] as const },
};

export const billQuery = (repositories: Repositories, id: string) =>
  queryOptions({
    queryKey: queryKeys.bills.detail(id),
    queryFn: async () => unwrap(await repositories.bills.get(id)),
  });
```

- `unwrap()` turns a `Result` into data or throws the `AppError`, so Query's `error` is always an `AppError`.
- Set `networkMode: "always"` for queries and mutations. By default TanStack Query pauses when the browser is offline, and our data is on the device.
- `staleTime: Infinity`, `retry: false`. Saves and sync invalidate keys.

---

## XState v5

Docs: https://stately.ai/docs

- v5 only: `setup()`, `createActor`, `fromPromise`; no `Machine()`, no `interpret()`, no `cond` (it is `guard`).
- Declare actors in `setup()` and supply the real ones with `machine.provide({ actors })`. Tests supply fakes the same way.
- React: `useActorRef` plus `useSelector`.
- The full capture machine is in `architecture.md`.

---

## Zustand

```ts
// apps/web/src/stores/preferences.ts

import { Preferences as NativePreferences } from "@capacitor/preferences";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type Preferences = {
  language: "en" | "fil";
  largeText: boolean;
  setLanguage: (language: "en" | "fil") => void;
  setLargeText: (largeText: boolean) => void;
};

// Native storage on Android, localStorage in a browser. Android never clears it to free space.
const storage = {
  getItem: async (key: string) => (await NativePreferences.get({ key })).value,
  setItem: async (key: string, value: string) => NativePreferences.set({ key, value }),
  removeItem: async (key: string) => NativePreferences.remove({ key }),
};

export const usePreferences = create<Preferences>()(
  persist(
    (set) => ({
      language: "en",
      largeText: false,
      setLanguage: (language) => set({ language }),
      setLargeText: (largeText) => set({ largeText }),
    }),
    { name: "listbud-preferences", storage: createJSONStorage(() => storage), skipHydration: true },
  ),
);
```

Select slices (`usePreferences((state) => state.language)`) to avoid extra renders. Reading native storage is asynchronous, so `main.tsx` awaits `usePreferences.persist.rehydrate()` before the first render. Otherwise the app flashes in the wrong language. Do not wait for `hasHydrated()`: it stays false when the stored text is damaged, and the app would never start.

---

## Zod 4

Docs: https://zod.dev

- Import `import { z } from "zod"`.
- Error text uses `message("errors:name.required")` from `packages/domain/src/message.ts`. Our values are i18n keys, and the compiler checks them.
- Formats are top-level: `z.email()`, `z.iso.date()`, `z.iso.datetime()`.
- Use `z.infer<typeof schema>` for types. Never write a type by hand that a schema already describes.
- Amounts are `z.number().int()`. A decimal in an amount is a bug, and the schema catches it.

---

## i18next

```ts
// packages/i18n/src/index.ts
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { en, fil } from "./resources";

export async function initI18n(language: "en" | "fil") {
  await i18n.use(initReactI18next).init({
    resources: { en, fil },
    lng: language,
    fallbackLng: "en",
    defaultNS: "common",
    interpolation: { escapeValue: false }, // React already escapes text
    returnNull: false,
  });
  return i18n;
}
```

- Type keys with i18next's `CustomTypeOptions`, so a missing key is a type error. In version 27 a missing variable is one too, but only when the resources are `as const`.
- `useTranslation("bills")` accepts keys from `bills` only. List every namespace that a component uses: `useTranslation(["expenses", "errors"])`, then `t("empty.none")` and `t("errors:record.notFound")`.
- Dates come from `Intl.DateTimeFormat("en-PH")` and `("fil-PH")`: "Dec 28, 2026" and "Dis 28, 2026". Check month names on an old phone, because the WebView supplies them.
- Money comes from `formatPesos()` in both languages.

---

## Recharts

- Only inside `packages/ui/src/components/charts`.
- `TrendChart` uses `ResponsiveContainer` with a fixed height, `LineChart` and `accessibilityLayer`.
- Resolve colours with `readToken()`. SVG attributes do not accept Tailwind classes for every property.
- `isAnimationActive={false}`.
- `StepChart`, `CategoryBars` and `BudgetBar` are plain elements. They do not need a chart library.

---

## react-hook-form

```tsx
// apps/web/src/lib/useAppForm.ts wraps useForm. Every form uses it.
const { text, errorOf, control, handleSubmit, formState } = useAppForm({
  schema: expenseInputSchema,
  defaultValues,
  firstField: "merchant",
});

<Field label={t("…")} error={errorOf("merchant")}>
  {(field) => <Input {...field} {...text("merchant")} />}
</Field>;
```

It checks a field when the person leaves it after typing, and all of them on save. `mode: "onBlur"` also complains about an empty field that was only passed through, and the new line of text moves the button away from under the finger. Give the main button `type="submit"`, so it does not take the focus before the click.

`AmountField`, `DateField` and the pickers use `Controller`, because their values are centavos and dates, not text. Error messages are i18n keys from the schema.

---

## Vitest

- `environment: "node"` for packages, `"jsdom"` for components.
- Fix the time: `vi.setSystemTime(new Date("2026-12-25T09:00:00+08:00"))`.
- Run the date tests with `TZ=America/New_York` as well as `TZ=Asia/Manila`. A due date that moves by one day in one of them is a bug.

---

## Playwright (flows and screenshots)

The setup is in `apps/web/playwright.config.ts`. `bun run e2e` builds the app with the real records and the real browser adapters, serves it on port 4173 and uses the Chrome of the computer.

- The flows run on a build, because `vite dev` has no service worker and so cannot open without a connection.
- With `VITE_DEVICE_MODE=mock` the app always believes that it has a connection. Do not use it for offline flows.
- An amount is in the name of a button in words: "1699 pesos", not "₱1,699.00".
- Offline flows: wait for `navigator.serviceWorker.ready`, then `await context.setOffline(true)`, and check with a `fetch` that the network is really gone.
- Screenshots: reduced motion, `await page.evaluate(() => document.fonts.ready)`, fixed seed and date.
- Camera steps use the mock device adapter. Real camera and notifications are checked by hand on a phone.

---

## Biome

```json
{
  "$schema": "https://biomejs.dev/schemas/2.6.12/schema.json",
  "files": { "includes": ["**", "!**/routeTree.gen.ts", "!**/dist/**", "!**/android/**"] },
  "css": { "parser": { "tailwindDirectives": true } },
  "formatter": { "indentStyle": "space", "indentWidth": 2, "lineWidth": 120 },
  "linter": {
    "rules": {
      "preset": "recommended",
      "suspicious": { "noExplicitAny": "error", "noConsole": "error" },
      "style": { "noNonNullAssertion": "error", "useImportType": "error" }
    }
  }
}
```

---

## Recipes

Working patterns that several screens share. Each lives in one place; screens call the wrapper.

### Money

```ts
// packages/domain/src/money.ts
import { z } from "zod";

/** Money is always a whole number of centavos. ₱2,450.75 is 245075. */
export const centavosSchema = z.number().int().nonnegative();
export type Centavos = z.infer<typeof centavosSchema>;

/** Turns typed text into centavos. Returns null when the text is not a valid amount. */
export function parsePesos(input: string): Centavos | null {
  const cleaned = input.replace(/[₱,\s]/g, "");
  const match = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) return null;
  const pesos = Number(match[1]);
  const centavos = Number((match[2] ?? "").padEnd(2, "0"));
  return pesos * 100 + centavos;
}

const pesoFormat = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });

export function formatPesos(amount: Centavos): string {
  return pesoFormat.format(amount / 100); // division happens only here, for display
}

export function sumCentavos(amounts: readonly Centavos[]): Centavos {
  return amounts.reduce((total, amount) => total + amount, 0);
}
```

### Calendar dates

```ts
// packages/domain/src/dates.ts
/** A calendar date with no time and no zone: "2026-12-28". Compares correctly as a string. */
export type LocalDate = string;

const DAY_MS = 86_400_000;
const toUtc = (date: LocalDate): Date => new Date(`${date}T00:00:00Z`);
const fromUtc = (date: Date): LocalDate => date.toISOString().slice(0, 10);

export function addDays(date: LocalDate, days: number): LocalDate {
  return fromUtc(new Date(toUtc(date).getTime() + days * DAY_MS));
}

/** Adds months and clamps to the last day when the target month is shorter. */
export function addMonths(date: LocalDate, months: number): LocalDate {
  const start = toUtc(date);
  const target = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(start.getUTCDate(), lastDay));
  return fromUtc(target);
}

export function daysBetween(from: LocalDate, to: LocalDate): number {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / DAY_MS);
}

/** Today in the Philippines, whatever zone the phone or the test machine is set to. */
export function todayInManila(now: Date): LocalDate {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(now);
}
```

Never use `new Date("2026-12-28")` and then a local getter. In the Philippines it works; on a relative's laptop in Los Angeles it shows December 27.

### Image preparation

```ts
// packages/receipts/src/prepareImage.ts
export const RECEIPT_MAX_EDGE_PX = 2000;
export const RECEIPT_JPEG_QUALITY = 0.8;

export type PreparedImage = { blob: Blob; width: number; height: number };

/** Shrinks and re-encodes the photo. Re-encoding also drops the GPS position stored in the original. */
export async function prepareImage(source: Blob, rotateDeg: 0 | 90 | 180 | 270 = 0): Promise<PreparedImage> {
  const bitmap = await createImageBitmap(source, { imageOrientation: "from-image" });
  const scale = Math.min(1, RECEIPT_MAX_EDGE_PX / Math.max(bitmap.width, bitmap.height));
  const drawnWidth = Math.round(bitmap.width * scale);
  const drawnHeight = Math.round(bitmap.height * scale);
  const sideways = rotateDeg === 90 || rotateDeg === 270;

  const canvas = document.createElement("canvas");
  canvas.width = sideways ? drawnHeight : drawnWidth;
  canvas.height = sideways ? drawnWidth : drawnHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas is not available");
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((rotateDeg * Math.PI) / 180);
  ctx.drawImage(bitmap, -drawnWidth / 2, -drawnHeight / 2, drawnWidth, drawnHeight);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", RECEIPT_JPEG_QUALITY));
  if (!blob) throw new Error("The photo could not be encoded");
  return { blob, width: canvas.width, height: canvas.height };
}
```

### Testing access rules without Docker

```ts
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
await db.exec(authStub);       // roles, auth.users and an auth.uid() that reads a setting
await db.exec(migrationSql);

async function as(userId: string, sql: string) {
  await db.exec(`set request.uid = '${userId}'; set role authenticated;`);
  try {
    return (await db.query(sql)).rows;
  } finally {
    await db.exec("reset role");
  }
}
```

Quick enough to run on every save. The same tests run against the local Supabase stack before a release, because the stub is not the real auth schema.

---

## Known Pitfalls

| Pitfall | Fix |
|---|---|
| `cap` stops with "requires NodeJS >=24.0.0" | Update Node.js |
| ₱ looks different from the digits | The `latin-ext` font file is missing in `fonts.css` |
| App shows an old version on the phone | Run `cap sync android` after the web build |
| APK opens a blank page or tries to reach a computer | `server.url` was left in `capacitor.config.ts` |
| Queries never run in airplane mode | Set `networkMode: "always"` in TanStack Query |
| Due date is one day off | A `LocalDate` went through `new Date()`; use the helpers |
| `0.1 + 0.2` in a total | An amount was not in centavos |
| Same bill appears twice after sync | A period ID was random; use `billPeriodId()` |
| Update does nothing and gives no error | Row Level Security matched no row, or `rev` was old |
| "infinite recursion detected in policy" | A policy reads its own table; use the private function |
| Sign-up email never arrives | Custom SMTP is not set up |
| `db push` did not change the online project | CLI v3 is local by default; add `--remote` |
| Notification never arrives | Permission refused, battery saver, or the ID is not a 32-bit integer |
| Photo is sideways | `imageOrientation: "from-image"` is missing |
| Classes from `packages/ui` missing in the app | Add `@source` in `app.css` |
| `bg-gray-100` does nothing | By design; the default palette is removed |
| `text-body` disappears when `text-ink` is added | Use our `cn()`, which knows the custom sizes |
| Zod or Supabase example fails | It was written for an older major version |
