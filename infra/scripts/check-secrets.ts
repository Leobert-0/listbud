/**
 * Fails when a file that Git knows, or would add, has a key that must stay secret.
 * Usage: bun infra/scripts/check-secrets.ts
 * With a folder it looks at every file in there instead, such as a build: check-secrets.ts apps/web/dist
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const SECRETS: Record<string, RegExp> = {
  "a Supabase secret key": /sb_secret_[\w-]{10,}/,
  // The older keys are tokens. The role is in the middle part, as base64 of "service_role" in its three positions.
  "an old Supabase service key": /eyJ[\w-]+\.[\w-]*(?:c2VydmljZV9yb2xl|NlcnZpY2Vfcm9sZ|zZXJ2aWNlX3JvbG)[\w-]*\./,
  "a Supabase access token": /sbp_[0-9a-f]{40}/,
  "an AI provider key": /\bsk-[\w-]{20,}/,
  "a Google API key": /AIza[\w-]{35}/,
  "a private key": /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/,
  "a database address with its password": /postgres(?:ql)?:\/\/[^\s:/]+:(?!postgres@)[^\s@[<]+@/,
};

const folder = process.argv[2];
const files = folder ? filesIn(folder) : filesOfGit();

const problems = files.flatMap((file) => {
  const text = readFileSync(file, "latin1");
  // The file and the kind only. The key itself must not go into a log.
  return Object.entries(SECRETS).flatMap(([kind, pattern]) => (pattern.test(text) ? [`  ${file} has ${kind}`] : []));
});

if (problems.length > 0) {
  console.error(problems.join("\n"));
  console.error("\ncheck:secrets found a key. Take it out, and make a new one: the old one is not secret any more.");
  process.exit(1);
}
console.log(`check:secrets passed for ${files.length} files.`);

function filesOfGit(): string[] {
  return execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  })
    .split("\0")
    .filter((file) => file !== "" && existsSync(file));
}

function filesIn(path: string): string[] {
  return readdirSync(path, { recursive: true, encoding: "utf8" })
    .map((file) => join(path, file))
    .filter((file) => statSync(file).isFile());
}
