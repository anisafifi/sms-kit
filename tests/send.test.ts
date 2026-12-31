import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  automas,
  createSmsClient,
  providerIds,
  getProviderAdapter,
  sendSms,
  twilio,
} from "../src";

const fetchMock = vi.fn<typeof fetch>();
const message = { to: [" +880 1700-000000 "], message: "hi" };
const env = {
  TWILIO_ACCOUNT_SID: "AC1",
  TWILIO_AUTH_TOKEN: "tök",
  TWILIO_FROM: "+15005550006",
};

beforeEach(() => {
  fetchMock.mockImplementation(async () => new Response('{"ok":true}'));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("sending", () => {
  it("reads credentials from the passed env and encodes UTF-8 auth", async () => {
    const result = await sendSms({ provider: "twilio", message, env });
    expect(result.success).toBe(true);

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe(
      "https://api.twilio.com/2010-04-01/Accounts/AC1/Messages.json"
    );
    const auth = new Headers(init?.headers).get("Authorization")!;
    const bytes = Uint8Array.from(atob(auth.slice(6)), (c) => c.charCodeAt(0));
    expect(new TextDecoder().decode(bytes)).toBe("AC1:tök");
    expect(new URLSearchParams(String(init?.body)).get("To")).toBe("+8801700000000");
  });

  it("works through createSmsClient", async () => {
    const client = createSmsClient({ adapter: twilio, env });
    expect((await client.send(message)).success).toBe(true);
  });

  it("returns non-JSON bodies as text", async () => {
    fetchMock.mockResolvedValue(new Response("Bad Gateway", { status: 502 }));
    const result = await sendSms({ provider: "twilio", message, env });
    expect(result).toMatchObject({ success: false, statusCode: 502, data: "Bad Gateway" });
  });

  it("resolves instead of throwing on network errors", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));
    const result = await sendSms({ provider: "twilio", message, env });
    expect(result.errorDetail).toMatchObject({ code: "NETWORK_ERROR", retryable: false });
    expect(result.error).toContain("offline");
  });

  it("rejects blank recipients without calling the provider", async () => {
    const client = createSmsClient({ adapter: twilio, env });
    const result = await client.send({ to: ["  "], message: "hi" });
    expect(result.success).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports an error when Automas rejects with HTTP 200", async () => {
    fetchMock.mockResolvedValue(new Response('{"error":5}'));
    const client = createSmsClient({ adapter: automas, config: { apiKey: "k" } });
    const result = await client.send(message);
    expect(result.errorDetail).toMatchObject({ code: "PROVIDER_REJECTED", providerCode: "5" });
  });

  it("keeps providerIds in sync with the registry", () => {
    expect(providerIds.map((id) => getProviderAdapter(id).id)).toEqual(providerIds);
    expect(providerIds).toHaveLength(9);
  });
});
