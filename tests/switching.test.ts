import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSms } from "../src";
import { toBdFormat, toE164 } from "../src/core/phone";

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

const env = {
  SMS_SENDER_ID: "Brand",
  TWILIO_ACCOUNT_SID: "AC1",
  TWILIO_AUTH_TOKEN: "t",
  BULKSMSBD_API_KEY: "k",
  SMSNETBD_API_KEY: "k",
  MIMSMS_USERNAME: "u",
  MIMSMS_API_KEY: "k",
};

describe("switching providers", () => {
  it.each([
    ["twilio", '{"sid":"SM1"}', "SM1", "To", "+8801712345678"],
    ["bulksmsbd", '{"response_code":202,"message_id":7}', "7", "number", "8801712345678"],
    ["smsnetbd", '{"error":0,"data":{"request_id":9}}', "9", "to", "8801712345678"],
    ["mimsms", '{"statusCode":"200","trxnId":"T1"}', "T1", "MobileNumber", "8801712345678"],
  ])("works with %s by changing only env", async (provider, reply, id, field, to) => {
    fetchMock.mockResolvedValue(new Response(reply));
    const sms = createSms({ env: { ...env, SMS_PROVIDER: provider } });
    const input = provider === "twilio" ? "+880 1712-345678" : "01712 345-678";
    const result = await sms.send({ to: [input], message: "hi" });

    expect(result).toMatchObject({ success: true, provider, messageId: id });
    const body = String(fetchMock.mock.calls[0][1]?.body);
    const sent = body.startsWith("{") ? JSON.parse(body)[field] : new URLSearchParams(body).get(field);
    expect(sent).toBe(to);
    expect(body).toContain("Brand");
  });

  it("applies per-provider settings and prefers an explicit provider", async () => {
    fetchMock.mockResolvedValue(new Response("{}"));
    const sms = createSms({
      provider: "twilio",
      providers: { twilio: { from: "+1500" } },
      env: { ...env, SMS_PROVIDER: "bulksmsbd" },
    });
    await sms.send({ to: ["8801712345678"], message: "hi" });
    expect(String(fetchMock.mock.calls[0][1]?.body)).toContain("From=%2B1500");
  });

  it.each([
    [undefined, "INVALID_OPTIONS"],
    ["nope", "UNSUPPORTED_PROVIDER"],
  ])("reports SMS_PROVIDER=%s", async (provider, code) => {
    const result = await createSms({ env: { SMS_PROVIDER: provider } }).send({
      to: ["1"],
      message: "hi",
    });
    expect(result.errorDetail?.code).toBe(code);
  });

  it("formats numbers without guessing foreign country codes", () => {
    expect(toBdFormat("00880 1712-345678")).toBe("8801712345678");
    expect(toE164("4155551234")).toBe("4155551234");
  });
});
