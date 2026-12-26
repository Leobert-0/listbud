/**
 * Builds what people get: the signed APK, or the files of the browser version.
 * It sets the modes itself, because an .env.local made for development would put sample data in a release.
 * Usage: bun infra/scripts/release.ts android | web
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseEnv } from "node:util";

const WEB = resolve(import.meta.dirname, "../../apps/web");
const ANDROID = join(WEB, "android");
const APK = join(ANDROID, "app/build/outputs/apk/release/app-release.apk");
const NEEDED = ["VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY", "VITE_CONTACT_EMAIL"];

const target = process.argv[2];
if (target !== "android" && target !== "web") stop("Say what to build: android or web");

const localFile = join(WEB, ".env.local");
const env = {
  ...(existsSync(localFile) ? parseEnv(readFileSync(localFile, "utf8")) : {}),
  ...process.env,
  VITE_DATA_MODE: "local",
  VITE_DEVICE_MODE: "auto",
  VITE_ENABLE_GALLERY: "",
};
const missing = NEEDED.filter((name) => !env[name]);
if (missing.length > 0) stop(`Set these in apps/web/.env.local first: ${missing.join(", ")}`);
if (!env.VITE_SUPABASE_URL?.startsWith("https://")) stop("VITE_SUPABASE_URL must start with https://");
if (target === "android" && !existsSync(join(ANDROID, "keystore.properties"))) {
  stop("There is no signing key. README.md says how to make one, under Release");
}

run("bun", ["run", target === "android" ? "build:android" : "build"], WEB);
run("bun", [join(import.meta.dirname, "check-secrets.ts"), join(WEB, "dist")], WEB);
if (target === "android") {
  run("bun", ["run", "cap", "sync", "android"], WEB);
  const gradle = join(ANDROID, process.platform === "win32" ? "gradlew.bat" : "gradlew");
  run(gradle, ["assembleRelease"], ANDROID);
}
console.log(`\nReady: ${target === "android" ? APK : join(WEB, "dist")}`);

function run(command: string, args: string[], cwd: string): void {
  // Windows starts a .bat file only through a shell, and then a path with a space needs quotes.
  const isBatch = command.endsWith(".bat");
  execFileSync(isBatch ? `"${command}"` : command, args, { cwd, env, stdio: "inherit", shell: isBatch });
}

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}
