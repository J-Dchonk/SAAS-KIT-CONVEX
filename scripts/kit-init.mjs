// pnpm kit:init <project-name> [--yes]
//
// Turns a fresh copy of SAAS-KIT-CONVEX into a new project: renames it, removes the
// demo (src/demo/) and the /docs pages, and copies the tutorials to
// docs/guides/. Sign-in, billing and the database stay. Without --yes it only
// lists the changes. Run it once, in the new project, never in the kit itself;
// it deletes itself when done.

// Home page written in place of the demo landing page.
const HOME = `import { createFileRoute } from "@tanstack/react-router";
import { NavigationBar } from "@/components/navigation";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <NavigationBar />
      <main className="mx-auto flex max-w-3xl flex-col items-start gap-6 px-6 pt-40 pb-24">
        <h1 className="text-4xl font-bold tracking-tight">{{NAME}}</h1>
        <p className="text-lg text-muted-foreground">
          Remplacez cette page par l'accueil de votre projet.
        </p>
        <a
          href="/app"
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Accéder à l'application
        </a>
      </main>
    </div>
  );
}
`;

const KIT = {
  "app": "apps/user-application",
  "worker": "jd-convex-start-app",
  "remove": ["src/demo", "src/routes/_static", "src/components/docs"],
  "write": {
    "src/routes/index.tsx": HOME
  },
  "navigation": "src/components/navigation/navigation-bar.tsx",
  "dropLines": {
    "src/routes/_auth/app/index.tsx": ["import { ConvexRealtimeDemo } from '@/demo'", "      <ConvexRealtimeDemo />"]
  },
  "regenerate": [
    ["pnpm", "--filter", "jd-convex-start-app", "run", "build"]
  ]
};

// ---------------------------------------------------------------------------
// Everything below is shared by the four kits.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const apply = args.includes("--yes");
const name = args.find((arg) => !arg.startsWith("--"));

function fail(message) {
  console.error(`kit:init: ${message}`);
  process.exit(1);
}

if (!name || !/^[a-z][a-z0-9-]{1,49}[a-z0-9]$/.test(name)) {
  fail(
    "usage: pnpm kit:init <project-name> [--yes]\n" +
      "  <project-name>: lowercase letters, digits and dashes, 3 to 51 characters (it becomes the Worker name).\n" +
      "  Without --yes, only lists the changes.",
  );
}

const git = (...gitArgs) => execFileSync("git", gitArgs, { cwd: root, encoding: "utf8" });
if (git("status", "--porcelain").trim()) {
  fail("commit or set aside your changes first, so the result of kit:init can be reviewed and reverted.");
}

const app = KIT.app;
const at = (path) => join(root, path);
const read = (path) => readFileSync(at(path), "utf8");
const docsSource = `${app}/public/docs`;
const guides = readdirSync(at(docsSource)).filter((file) => file.endsWith(".md"));
const fill = (text) => text.replaceAll("{{NAME}}", name);

// 1. Plan every change in memory, checking each target first: a kit that
//    drifted from this script stops here, before any file is touched.
const writes = new Map();
const removals = [...KIT.remove.map((path) => `${app}/${path}`), docsSource, "scripts/kit-init.mjs"];
const pending = (path) => (writes.has(path) ? writes.get(path) : read(path));
function replaceOnce(path, from, to) {
  const text = pending(path);
  const count =
    typeof from === "string"
      ? text.split(from).length - 1
      : (text.match(new RegExp(from.source, `${from.flags.replace("g", "")}g`)) ?? []).length;
  if (count !== 1) fail(`${path}: expected one match for ${String(from).slice(0, 80)}, found ${count}.`);
  writes.set(path, text.replace(from, () => to));
}

for (const path of removals) if (!existsSync(at(path))) fail(`${path} is missing.`);

// Rename: root package, Worker, agent instructions.
replaceOnce("package.json", /"name": "[^"]+"/, `"name": "${name}"`);
replaceOnce("package.json", /\n\s*"kit:init": "[^"]+",?/, "");
replaceOnce(`${app}/cloudflare.config.ts`, `name: "${KIT.worker}"`, `name: "${name}"`);
// Rollback file kept until the first cf deploy; renamed too while it exists.
if (existsSync(at(`${app}/wrangler.jsonc`))) {
  replaceOnce(`${app}/wrangler.jsonc`, `"name": "${KIT.worker}"`, `"name": "${name}"`);
}
replaceOnce("AGENTS.md", /^# .+$/m, `# ${name}`);
replaceOnce("README.md", /^# .+$/m, `# ${name}`);
replaceOnce("README.md", /## Start a new project\n[\s\S]*?\n(?=## )/, "");

// Agent rules: the demo folder and the served tutorials are gone.
replaceOnce("AGENTS.md", /\n- `[^`]+\/src\/demo\/` and the `\/docs` pages are kit teaching material[^\n]*/, "");
replaceOnce("AGENTS.md", /\npnpm kit:init [^\n]*/, "");
replaceOnce(
  "AGENTS.md",
  /Kit tutorials live in `[^`]+` and are served at `\/docs`, in English\./,
  "Guides for the features inherited from the kit live in `docs/guides/`, in English.",
);

// Pages: home page without the demo, navigation without kit links, and
// the kit-specific edits listed above.
for (const [path, content] of Object.entries(KIT.write)) writes.set(`${app}/${path}`, fill(content));
replaceOnce(
  `${app}/${KIT.navigation}`,
  /const navigationItems: NavigationItem\[\] = \[[\s\S]*?\n\];/,
  "const navigationItems: NavigationItem[] = [];",
);
for (const [path, lines] of Object.entries(KIT.dropLines ?? {})) {
  for (const line of lines) replaceOnce(`${app}/${path}`, `${line}\n`, "");
}

// Tutorials move to docs/guides/; links between them become relative.
for (const file of guides) {
  const text = read(`${docsSource}/${file}`).replace(/\]\(\/docs\/([a-z0-9-]+)(#[^)]*)?\)/g, "]($1.md$2)");
  writes.set(`docs/guides/${file}`, text);
}

// Every other tracked mention of the old tutorial folder points to the guides.
const tracked = git("ls-files").split("\n").filter(Boolean);
for (const path of tracked) {
  if (removals.some((removed) => path === removed || path.startsWith(`${removed}/`))) continue;
  if (!/\.(md|mdx|ts|tsx|astro|mjs|js|json|jsonc|ya?ml)$/.test(path) || path === "pnpm-lock.yaml") continue;
  const text = pending(path);
  if (text.includes(`${docsSource}/`)) writes.set(path, text.replaceAll(`${docsSource}/`, "docs/guides/"));
}

// 2. Show the plan, then apply it with --yes.
console.log(`kit:init ${name}`);
for (const path of removals) console.log(`  remove  ${path}`);
for (const path of [...writes.keys()].sort()) console.log(`  ${existsSync(at(path)) ? "update" : "create"}  ${path}`);
if (!apply) {
  console.log("\nNothing changed. Run again with --yes to apply.");
  process.exit(0);
}

for (const path of removals) rmSync(at(path), { recursive: true });
for (const [path, text] of writes) {
  mkdirSync(dirname(at(path)), { recursive: true });
  writeFileSync(at(path), text);
}
for (const command of KIT.regenerate ?? []) {
  console.log(`\n$ ${command.join(" ")}`);
  execFileSync(command[0], command.slice(1), { cwd: root, stdio: "inherit" });
}

console.log(`\nDone. Review with \`git status\`, then run \`pnpm typecheck && pnpm test && pnpm build\`.`);
