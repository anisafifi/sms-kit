import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSmsClient, twilio } from "../src";
import { allowCountries, getRecipientCountry } from "../src/countries";

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  fetchMock.mockImplementation(async () => new Response("{}"));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

const config = { accountSid: "AC1", authToken: "t", from: "+1500" };
const send = (to: string[], countries = "bd, us") =>
  createSmsClient({
    adapter: twilio,
    config,
    recipientGuard: allowCountries(countries),
  }).send({ to, message: "hi" });

describe("getRecipientCountry", () => {
  it.each([
    ["+880 1712-345678", "BD"],
    ["008801712345678", "BD"],
    ["8801712345678", "BD"],
    ["01712345678", "BD"],
    ["+12015550123", "US"],
    ["+14165550123", "CA"],
    ["+18765551234", "JM"],
    ["+447400123456", "GB"],
  ])("reads %s as %s", (number, country) => {
    expect(getRecipientCountry(number)).toBe(country);
  });

  it.each([
    "4155550123",
    "+999123456789",
    "+8801712345678,+447400123456",
    "+8801712345678 ext 5",
    "whatsapp:+8801712345678",
  ])("rejects %s", (number) => {
    expect(getRecipientCountry(number)).toBeUndefined();
  });

  it("does not assume Bangladesh for local numbers on Twilio", () => {
    expect(getRecipientCountry("01712345678", "twilio")).toBeUndefined();
  });
});

describe("allowCountries", () => {
  it("sends to an allowed country", async () => {
    expect((await send(["+8801712345678"])).success).toBe(true);
  });

  it("sends nothing when any recipient is blocked", async () => {
    const result = await send(["+8801712345678", "+18765551234"]);
    expect(result.errorDetail).toMatchObject({
      code: "COUNTRY_NOT_ALLOWED",
      blockedRecipients: [{ to: "+18765551234", country: "JM" }],
    });
    expect(result.error).toBe(
      "Message not sent to any of the 2 recipients. ****1234: Jamaica (JM) is not an allowed country. Allowed: Bangladesh (BD), United States (US)."
    );
    expect(result.error).not.toContain("18765551234");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("says how to fix a number with no country", async () => {
    const result = await send(["4155550123"]);
    expect(result.errorDetail?.code).toBe("COUNTRY_UNKNOWN");
    expect(result.error).toContain("Write it with + and the country code");
  });

  it("uses the general code when reasons differ", async () => {
    const result = await send(["4155550123", "+447400123456"]);
    expect(result.errorDetail?.code).toBe("RECIPIENT_BLOCKED");
    expect(result.errorDetail?.blockedRecipients).toHaveLength(2);
  });

  it("keeps a custom guard's own wording", async () => {
    const client = createSmsClient({ adapter: twilio, config, recipientGuard: () => "opted out" });
    const result = await client.send({ to: ["+8801712345678"], message: "hi" });
    expect(result.error).toBe("Message not sent. ****5678: opted out");
  });

  it.each([undefined, "", " , ", "BD,XX"])("refuses the list %j", (list) => {
    expect(() => allowCountries(list)).toThrow();
  });
});
