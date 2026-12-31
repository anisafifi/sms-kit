import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  automas,
  bulksmsbd,
  createSmsClient,
  mimsms,
  sendSms,
  smsnetbd,
  smsto,
  twilio,
  type LogEntry,
  type SmsProviderId,
} from "../src";

const fetchMock = vi.fn<typeof fetch>();
const message = { to: ["8801712345678"], message: "secret text" };
const config = { accountSid: "AC1", authToken: "tok-123", from: "+1500" };
const reply = (body: string, status = 200) =>
  fetchMock.mockImplementation(async () => new Response(body, { status }));

beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("provider results", () => {
  const bd = createSmsClient({ adapter: bulksmsbd, config: { apiKey: "k", senderId: "s" } });
  const net = createSmsClient({ adapter: smsnetbd, config: { apiKey: "k" } });
  const mim = createSmsClient({
    adapter: mimsms,
    config: { username: "u", apiKey: "k", senderName: "s" },
  });

  it.each([
    [bd, '{"response_code":202}'],
    [net, '{"error":0}'],
    [mim, '{"statusCode":"200","status":"Success"}'],
  ])("accepts a success body %#", async (client, body) => {
    reply(body);
    expect((await client.send(message)).success).toBe(true);
  });

  it.each([
    [bd, '{"response_code":1007,"error_message":"Balance Insufficient"}', "INSUFFICIENT_BALANCE"],
    [net, '{"error":405,"msg":"Authorization required"}', "AUTH_FAILED"],
    [mim, '{"statusCode":"208","status":"Failed"}', "PROVIDER_REJECTED"],
    [bd, "<html>maintenance</html>", "INVALID_RESPONSE"],
  ])("detects a failure sent with HTTP 200 %#", async (client, body, code) => {
    reply(body);
    const result = await client.send(message);
    expect(result).toMatchObject({ success: false, errorDetail: { code } });
    expect(result.responses?.[0].body).toBe(body);
  });

  it.each([
    [401, "AUTH_FAILED", false],
    [429, "RATE_LIMITED", true],
    [500, "PROVIDER_UNAVAILABLE", false],
    [503, "PROVIDER_UNAVAILABLE", true],
  ])("classifies HTTP %i", async (status, code, retryable) => {
    reply('{"code":20003,"message":"Nope"}', status);
    const result = await createSmsClient({ adapter: twilio, config }).send(message);
    expect(result.errorDetail).toMatchObject({ code, retryable, providerCode: "20003" });
    expect(result.error).toContain("Nope");
  });

  it("times out", async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        })
    );
    const pending = createSmsClient({ adapter: twilio, config, timeoutMs: 50 }).send(message);
    await vi.advanceTimersByTimeAsync(50);
    expect((await pending).errorDetail?.code).toBe("TIMEOUT");
  });

  it("keeps earlier successes when a later Twilio send fails", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response("{}"))
      .mockRejectedValueOnce(new Error("offline"));
    const client = createSmsClient({ adapter: twilio, config });
    const result = await client.send({ to: ["1", "2"], message: "hi" });
    expect(result.errorDetail?.code).toBe("PARTIAL_FAILURE");
    expect(result.data).toMatchObject([{ to: "1", ok: true }, { to: "2", ok: false }]);
  });

  it("redacts the API key from network errors", async () => {
    fetchMock.mockRejectedValue(new Error("failed: https://x/?api_key=tok-123"));
    const client = createSmsClient({ adapter: automas, config: { apiKey: "tok-123" } });
    expect((await client.send(message)).error).not.toContain("tok-123");
  });

  it("names unsupported and scaffolded providers", async () => {
    const unknown = await sendSms({ provider: "toString" as SmsProviderId, message });
    expect(unknown.errorDetail?.code).toBe("UNSUPPORTED_PROVIDER");
    const scaffold = createSmsClient({ adapter: smsto, config: { apiKey: "k" } });
    expect((await scaffold.send(message)).errorDetail?.code).toBe("NOT_IMPLEMENTED");
  });

  it("resolves when a custom env function throws", async () => {
    const env = () => {
      throw new Error("vault down");
    };
    const result = await createSmsClient({ adapter: twilio, env }).send(message);
    expect(result.error).toContain("vault down");
  });
});

describe("logger", () => {
  const run = async (
    logger: Parameters<typeof createSmsClient>[0]["logger"],
    env = {}
  ) => {
    reply('{"ok":true}');
    await createSmsClient({ adapter: twilio, config, logger, env }).send(message);
  };
  const capture = async (mode: "development" | "production", status: number) => {
    const entries: LogEntry[] = [];
    reply('{"message":"bad 8801712345678"}', status);
    const logger = { mode, sink: (entry: LogEntry) => entries.push(entry) };
    await createSmsClient({ adapter: twilio, config, logger }).send(message);
    return entries;
  };

  it("is off by default and can be toggled", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const env = { SMS_KIT_LOG: "true", SMS_KIT_ENV: "development" };
    await run(undefined);
    await run(false, env);
    expect(info).not.toHaveBeenCalled();
    await run(undefined, env);
    expect(info).toHaveBeenCalled();
  });

  it("is detailed but safe in development", async () => {
    const text = JSON.stringify(await capture("development", 400));
    expect(text).toContain("****5678");
    expect(text).toContain("bad");
    expect(text).not.toContain("tok-123");
    expect(text).not.toContain("secret text");
  });

  it("logs only problems, without provider text, in production", async () => {
    expect(await capture("production", 200)).toHaveLength(0);
    const entries = await capture("production", 400);
    expect(entries.map((entry) => entry.level)).toEqual(["error"]);
    expect(JSON.stringify(entries)).not.toContain("8801712345678");
  });

  it("does not fail a send when the sink throws", async () => {
    reply("{}");
    const logger = {
      level: "debug" as const,
      sink: () => {
        throw new Error("sink");
      },
    };
    const result = await createSmsClient({ adapter: twilio, config, logger }).send(message);
    expect(result.success).toBe(true);
  });
});
