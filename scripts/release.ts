// Bumps the version, commits, tags and pushes. GitHub Actions publishes.
//
//   bun run publish --patch | --minor | --major
//   bun run publish --current    tag the version already in package.json
//   add --dry-run to see what would happen
import { $ } from "bun";

const USAGE = "Usage: bun run publish --patch|--minor|--major|--current [--dry-run]";
const BRANCH = "main";

const args = process.argv.slice(2);

// npm and Bun also run a script named "publish" after publishing. With no
// flags, do nothing, so that can never start a release.
if (args.length === 0) {
  console.log(USAGE);
  process.exit(0);
}

function fail(message: string): never {
  console.error(`Release stopped: ${message}`);
  process.exit(1);
}

const dryRun = args.includes("--dry-run");
const flags = args.filter((arg) => arg !== "--dry-run");
const bump = flags[0]?.replace(/^--/, "");
if (flags.length !== 1 || !["--patch", "--minor", "--major", "--current"].includes(flags[0]!)) {
  fail(USAGE);
}

const pkg = await Bun.file("package.json").json();
const parts = /^(\d+)\.(\d+)\.(\d+)$/.exec(pkg.version);
if (!parts) fail(`package.json version "${pkg.version}" is not x.y.z.`);
const [major, minor, patch] = parts.slice(1).map(Number) as [number, number, number];

const version = {
  major: `${major + 1}.0.0`,
  minor: `${major}.${minor + 1}.0`,
  patch: `${major}.${minor}.${patch + 1}`,
  current: pkg.version,
}[bump as "major" | "minor" | "patch" | "current"];
const tag = `v${version}`;

// Refuse to release from a state that would publish something unexpected.
const branch = (await $`git rev-parse --abbrev-ref HEAD`.text()).trim();
if (branch !== BRANCH) fail(`switch to ${BRANCH} (you are on ${branch}).`);
if ((await $`git status --porcelain`.text()).trim()) fail("commit or stash your changes first.");

await $`git fetch --quiet --tags origin ${BRANCH}`;
const behind = (await $`git rev-list --count HEAD..origin/${BRANCH}`.text()).trim();
if (behind !== "0") fail(`${BRANCH} is ${behind} commit(s) behind origin. Pull first.`);
if ((await $`git tag --list ${tag}`.text()).trim()) fail(`tag ${tag} already exists.`);

console.log(`${pkg.name}: ${pkg.version} -> ${version} (tag ${tag})`);
if (dryRun) {
  console.log("Dry run: nothing was changed.");
  process.exit(0);
}

// Check before changing anything, so a failure leaves no commit or tag behind.
if ((await $`bun run check`.nothrow()).exitCode !== 0) fail("checks failed.");

if (version !== pkg.version) {
  const text = await Bun.file("package.json").text();
  await Bun.write(
    "package.json",
    text.replace(`"version": "${pkg.version}"`, `"version": "${version}"`)
  );
  await $`git add package.json`;
  await $`git commit -m ${`chore: release ${tag}`}`;
}
await $`git tag -a ${tag} -m ${tag}`;

// --atomic: the branch and tag arrive together or not at all.
if ((await $`git push --atomic origin ${BRANCH} ${tag}`.nothrow()).exitCode !== 0) {
  const undo =
    version !== pkg.version ? ` && git reset --hard HEAD~1` : "";
  fail(`push failed. Nothing was published. To undo locally: git tag -d ${tag}${undo}`);
}
console.log(`Pushed ${tag}. GitHub Actions will publish it.`);
