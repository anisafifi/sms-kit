// Type-checks every ```ts example in the JSDoc comments, so hover docs
// cannot drift from the real API. Run after `bun run build`.
import { Glob } from "bun";
import { mkdir, rm } from "node:fs/promises";

const dir = ".docs-examples";
await rm(dir, { recursive: true, force: true });
await mkdir(dir);

const sources = new Map<string, string>();
for (const file of new Glob("src/**/*.ts").scanSync()) {
  const text = await Bun.file(file).text();
  for (const [comment] of text.matchAll(/\/\*\*[\s\S]*?\*\//g)) {
    const body = comment.replace(/^[ \t]*\* ?/gm, "");
    for (const match of body.matchAll(/```ts\n([\s\S]*?)```/g)) {
      const name = `example-${sources.size}.ts`;
      sources.set(name, file);
      await Bun.write(
        `${dir}/${name}`,
        `${match[1]}\ndeclare const env: Record<string, string>;\nexport {};\n`
      );
    }
  }
}

await Bun.write(
  `${dir}/tsconfig.json`,
  JSON.stringify({ extends: "../tsconfig.json", include: ["*.ts"] })
);
const result = await Bun.$`tsc -p ${dir}/tsconfig.json`.nothrow().quiet();
if (result.exitCode !== 0) {
  console.error(result.stdout.toString());
  for (const [name, file] of sources) console.error(`${name} <- ${file}`);
  process.exit(1);
}
await rm(dir, { recursive: true, force: true });
console.log(`${sources.size} doc examples type-check`);
