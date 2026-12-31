import { Glob } from "bun";
import { rm } from "node:fs/promises";

const providers = [...new Glob("src/providers/*.ts").scanSync()].filter(
  (file) => !file.endsWith("registry.ts")
);
const entrypoints = ["src/index.ts", "src/countries.ts", ...providers];

await rm("dist", { recursive: true, force: true });

// Bun supports code splitting for ESM only, so each CJS entry is standalone.
for (const [format, ext, splitting] of [
  ["esm", "mjs", true],
  ["cjs", "js", false],
] as const) {
  await Bun.build({
    entrypoints,
    root: "src",
    outdir: "dist",
    target: "browser", // web-standard output, no Node shims
    external: ["libphonenumber-js"],
    format,
    splitting,
    naming: { entry: `[dir]/[name].${ext}`, chunk: `chunk-[hash].${ext}` },
    throw: true,
  });
}

// Bun does not emit declarations.
await Bun.$`tsc -p tsconfig.build.json`;
