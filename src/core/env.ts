/**
 * One place configuration values can come from:
 *
 * - a plain object: Workers `env`, Hono `c.env`, `process.env`, `Bun.env`,
 *   `import.meta.env`, SvelteKit `$env/dynamic/private`
 * - a getter function: Fastly `env`, or your own lookup
 * - an object with `get(name)`: `Deno.env`, `Netlify.env`, `Map`
 */
export type SingleEnvSource =
  | ((key: string) => string | undefined)
  | { get(key: string): string | undefined }
  | object;

/** A single source, or several checked in order (first match wins). */
export type EnvSource = SingleEnvSource | readonly EnvSource[];

/** Returns the value for a key, or `undefined` when unset or empty. */
export type EnvReader = (key: string) => string | undefined;

type Getter = { get(key: string): string | undefined };

type RuntimeGlobals = {
  process?: { env?: Record<string, string | undefined> };
  Bun?: { env?: Record<string, string | undefined> };
  Deno?: { env?: Getter };
  Netlify?: { env?: Getter };
};

// Edge `env` objects also hold bindings (KV, D1, ...), so only strings count.
// An empty string (`KEY=` in a .env file) counts as unset.
function asValue(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

function lookup(source: EnvSource, key: string): string | undefined {
  if (Array.isArray(source)) {
    for (const item of source as readonly EnvSource[]) {
      const value = lookup(item, key);
      if (value !== undefined) return value;
    }
    return undefined;
  }
  if (typeof source === "function") return asValue(source(key));
  if ("get" in source && typeof source.get === "function") {
    return asValue(source.get(key));
  }
  return asValue((source as Record<string, unknown>)[key]);
}

// Globals that can be detected without importing runtime-specific modules.
const runtimeSources: ((runtime: RuntimeGlobals, key: string) => unknown)[] = [
  (runtime, key) => runtime.process?.env?.[key],
  (runtime, key) => runtime.Bun?.env?.[key],
  (runtime, key) => runtime.Netlify?.env?.get(key),
  (runtime, key) => runtime.Deno?.env?.get(key),
];

function runtimeLookup(key: string): string | undefined {
  for (const read of runtimeSources) {
    try {
      const value = asValue(read(globalThis as RuntimeGlobals, key));
      if (value !== undefined) return value;
    } catch {
      // e.g. Deno throws when env access has not been granted.
    }
  }
  return undefined;
}

/**
 * Creates a lookup that checks `source` first, then `process.env`, `Bun.env`,
 * `Netlify.env` and `Deno.env`. Useful inside custom adapters.
 *
 * @param source - Object, function, `get()` holder, or an array of them.
 *
 * @example
 * ```ts
 * import { createEnvReader } from "sms-kit";
 *
 * const read = createEnvReader([{ SMS_PROVIDER: "twilio" }, env]);
 * read("SMS_PROVIDER"); // "twilio"
 * ```
 */
export function createEnvReader(source?: EnvSource): EnvReader {
  return (key) =>
    (source ? lookup(source, key) : undefined) ?? runtimeLookup(key);
}
