import { afterEach, describe, expect, it, vi } from "vitest";
import { createEnvReader } from "../src/core/env";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("createEnvReader", () => {
  it.each([
    ["object", { KEY: "v" }],
    ["function", (key: string) => (key === "KEY" ? "v" : undefined)],
    ["getter", new Map([["KEY", "v"]])],
  ])("reads from a %s source", (_name, source) => {
    expect(createEnvReader(source)("KEY")).toBe("v");
  });

  it("ignores non-string bindings", () => {
    expect(createEnvReader({ SMS_KIT_DB: {} })("SMS_KIT_DB")).toBeUndefined();
  });

  it("checks layered sources in order", () => {
    const read = createEnvReader([{ A: "first" }, [new Map([["A", "x"], ["B", "second"]])]]);
    expect(read("A")).toBe("first");
    expect(read("B")).toBe("second");
  });

  it("treats empty strings as unset", () => {
    expect(createEnvReader([{ A: "" }, { A: "next" }])("A")).toBe("next");
    expect(createEnvReader({ SMS_KIT_EMPTY: "" })("SMS_KIT_EMPTY")).toBeUndefined();
  });

  it.each(["Bun", "Netlify", "Deno"])("detects the %s global", (name) => {
    const env = { SMS_KIT_GLOBAL: name, get: () => name };
    vi.stubGlobal("process", undefined);
    vi.stubGlobal("Bun", undefined);
    vi.stubGlobal(name, { env });
    expect(createEnvReader()("SMS_KIT_GLOBAL")).toBe(name);
  });

  it("survives a runtime that denies env access", () => {
    vi.stubGlobal("process", undefined);
    vi.stubGlobal("Deno", {
      env: {
        get() {
          throw new Error("denied");
        },
      },
    });
    expect(createEnvReader()("SMS_KIT_DENIED")).toBeUndefined();
  });

  it("falls back to the runtime env, with the source taking priority", () => {
    vi.stubEnv("SMS_KIT_KEY", "runtime");
    expect(createEnvReader({})("SMS_KIT_KEY")).toBe("runtime");
    expect(createEnvReader({ SMS_KIT_KEY: "edge" })("SMS_KIT_KEY")).toBe("edge");
  });
});
