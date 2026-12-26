/**
 * Fails when a workspace depends on something the graph in context/architecture.md does not allow.
 * Usage: bun infra/scripts/check-deps.ts [repository root]
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

type Manifest = {
  name: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
};
type Workspace = { dir: string; key: string; manifest: Manifest };
type Import = { specifier: string; typeOnly: boolean };

const SCOPE = "@listbud/";
const TOOLING = new Set(["tsconfig", "vitest-config"]);

/** An arrow in architecture.md: the key may import from the values. */
const GRAPH: Record<string, readonly string[]> = {
  web: ["ui", "domain", "ledger", "receipts", "data", "sync", "device", "agent", "i18n", "mocks"],
  supabase: ["sync", "agent", "data", "domain", "mocks"],
  sync: ["data", "domain"],
  data: ["ledger", "domain", "mocks"],
  agent: ["ledger", "domain"],
  receipts: ["domain"],
  ledger: ["domain"],
  device: ["domain"],
  mocks: ["domain"],
  ui: ["domain"],
  i18n: [],
  domain: [],
};

/** Edges that exist for types only. */
const TYPE_ONLY: Record<string, readonly string[]> = {
  ui: ["domain"],
  ledger: ["i18n"],
  agent: ["i18n"],
  domain: ["i18n"],
};

/** External packages with a fixed home. Paths are relative to the repository root. */
const RESTRICTED: { matches: RegExp; allowed: RegExp; where: string }[] = [
  {
    matches: /^@supabase\/supabase-js$/,
    allowed: /^packages\/sync\//,
    where: "packages/sync",
  },
  {
    matches: /^@capacitor\//,
    allowed:
      /^(packages\/device\/|apps\/web\/src\/lib\/supabase\.ts$|apps\/web\/src\/stores\/|apps\/web\/capacitor\.config\.ts$)/,
    where: "packages/device, apps/web/src/lib/supabase.ts and apps/web/src/stores",
  },
  {
    matches: /^recharts$/,
    allowed: /^packages\/ui\/src\/components\/charts\//,
    where: "packages/ui/src/components/charts",
  },
];

const DOMAIN_EXTERNALS = new Set(["zod", "ulid"]);
const SOURCE_FILE = /\.(ts|tsx)$/;
const TEST_FILE = /\.test\.tsx?$/;
const SKIPPED_DIRS = new Set(["node_modules", "dist", "android", "coverage", ".turbo"]);

function listDirs(path: string): string[] {
  if (!existsSync(path)) return [];
  return readdirSync(path, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(path, entry.name));
}

function listSources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return SKIPPED_DIRS.has(entry.name) ? [] : listSources(path);
    return SOURCE_FILE.test(entry.name) ? [path] : [];
  });
}

function readWorkspaces(root: string): Workspace[] {
  return [...["apps", "packages", "tooling"].flatMap((group) => listDirs(join(root, group))), join(root, "supabase")]
    .filter((dir) => existsSync(join(dir, "package.json")))
    .map((dir) => {
      const manifest: Manifest = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
      return { dir, manifest, key: manifest.name.replace(SCOPE, "") };
    });
}

function readImports(source: string): Import[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const found: Import[] = [];
  for (const match of code.matchAll(/\b(import|export)\s+(type\s+)?([\w*\s{},$]*?)\s*from\s*["']([^"']+)["']/g)) {
    const names = /^\{([^}]*)\}$/.exec((match[3] ?? "").trim())?.[1];
    const everyNameIsType = names
      ?.split(",")
      .filter((name) => name.trim() !== "")
      .every((name) => name.trim().startsWith("type "));
    found.push({ specifier: match[4] ?? "", typeOnly: Boolean(match[2]) || everyNameIsType === true });
  }
  for (const match of code.matchAll(/\bimport\s*\(?\s*["']([^"']+)["']/g)) {
    found.push({ specifier: match[1] ?? "", typeOnly: false });
  }
  return found;
}

const packageName = (specifier: string): string =>
  specifier
    .split("/")
    .slice(0, specifier.startsWith("@") ? 2 : 1)
    .join("/");

function checkManifest({ key, manifest }: Workspace): string[] {
  const allowed = GRAPH[key];
  if (!allowed)
    return TOOLING.has(key) ? [] : [`${manifest.name} is not in the graph. Add it to architecture.md first.`];
  const typeOnly = TYPE_ONLY[key] ?? [];
  const problems: string[] = [];
  for (const [group, dependencies] of [
    ["dependencies", manifest.dependencies],
    ["peerDependencies", manifest.peerDependencies],
    ["devDependencies", manifest.devDependencies],
  ] as const) {
    for (const name of Object.keys(dependencies ?? {})) {
      if (!name.startsWith(SCOPE)) continue;
      const target = name.replace(SCOPE, "");
      const isDev = group === "devDependencies";
      if (allowed.includes(target) || (isDev && (TOOLING.has(target) || typeOnly.includes(target)))) continue;
      problems.push(`${manifest.name} may not list ${name} in ${group}`);
    }
  }
  return problems;
}

/** An Edge Function runs in Deno, which reads the deno.json next to it. It cannot see the workspace. */
function declaredFor(manifest: Manifest, file: string): { list: string; declared: ReadonlySet<string> } {
  const denoFile = join(dirname(file), "deno.json");
  if (existsSync(denoFile)) {
    const { imports }: { imports: Record<string, string> } = JSON.parse(readFileSync(denoFile, "utf8"));
    return { list: "deno.json", declared: new Set(Object.keys(imports)) };
  }
  const { dependencies, peerDependencies, devDependencies } = manifest;
  const all = { ...dependencies, ...peerDependencies, ...devDependencies };
  return { list: "package.json", declared: new Set(Object.keys(all)) };
}

function checkFile(root: string, workspace: Workspace, file: string): string[] {
  const { key, manifest, dir } = workspace;
  const path = relative(root, file).split(sep).join("/");
  const isTest = TEST_FILE.test(file) || path.includes("/tests/");
  const { list, declared } = declaredFor(manifest, file);
  const problems: string[] = [];
  const report = (message: string) => problems.push(`${path}: ${message}`);

  for (const { specifier, typeOnly } of readImports(readFileSync(file, "utf8"))) {
    if (specifier.startsWith(".")) {
      if (relative(dir, resolve(dirname(file), specifier)).startsWith(".."))
        report(`"${specifier}" leaves the package`);
      continue;
    }
    if (/^(@\/|node:|virtual:)/.test(specifier)) continue;

    const name = packageName(specifier);
    if (name === manifest.name) continue;
    if (name.startsWith(SCOPE)) {
      const target = name.replace(SCOPE, "");
      if (TOOLING.has(target)) continue;
      const listed = GRAPH[key]?.includes(target) ?? false;
      const asType = TYPE_ONLY[key]?.includes(target) ?? false;
      if (!listed && !asType) report(`may not import ${name}`);
      else if (asType && !typeOnly) report(`may import ${name} with "import type" only`);
      if (key === "data" && target === "mocks" && !isTest && !/sample/i.test(path)) {
        report("only sample repositories and tests may import @listbud/mocks");
      }
    } else if (key === "domain" && !isTest && path.includes("/src/") && !DOMAIN_EXTERNALS.has(name)) {
      report(`@listbud/domain may only use zod and ulid, not ${name}`);
    }

    const rule = RESTRICTED.find(({ matches }) => matches.test(name));
    if (rule && !rule.allowed.test(path)) report(`${name} belongs in ${rule.where}`);

    // Tests get Vitest from the shared preset. Everything else must be listed, because hoisting hides missing entries.
    const fromPreset = name === "vitest" && declared.has(`${SCOPE}vitest-config`);
    if (!declared.has(name) && !fromPreset) report(`${name} is missing from ${list}`);
  }
  return problems;
}

const root = resolve(process.argv[2] ?? ".");
const workspaces = readWorkspaces(root);
const problems = workspaces.flatMap((workspace) => [
  ...checkManifest(workspace),
  ...listSources(workspace.dir).flatMap((file) => checkFile(root, workspace, file)),
]);

if (problems.length > 0) {
  console.error(problems.map((problem) => `  ${problem}`).join("\n"));
  console.error(`\ncheck:deps found ${problems.length} problem(s). The rules are in context/architecture.md.`);
  process.exit(1);
}
console.log(`check:deps passed for ${workspaces.length} workspaces.`);
