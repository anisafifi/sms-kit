import type { ProviderAdapter, TwilioConfig } from "../types";
import { createEnvReader } from "../core/env";
import { toE164 } from "../core/phone";
import { isSmsError, SmsError, type SmsErrorDetail } from "../core/errors";
import { basicAuth } from "../core/http";
import { asRecord, missingConfig, rejection, messageId } from "../core/provider";

/**
 * Twilio adapter. Sends one request per recipient.
 *
 * Env:
 * - `TWILIO_ACCOUNT_SID` (required)
 * - `TWILIO_AUTH_TOKEN` (required)
 * - `TWILIO_FROM`: sender
 *
 * @example
 * ```ts
 * import { createSmsClient } from "sms-kit";
 * import { twilio } from "sms-kit/twilio";
 *
 * const sms = createSmsClient({ adapter: twilio, env });
 * await sms.send({ to: ["+8801712345678"], message: "Hello" });
 * ```
 */
export const twilio: ProviderAdapter<TwilioConfig> = {
  id: "twilio",
  async send({ message, config, env, request }) {
    const readEnv = createEnvReader(env);
    const accountSid = config?.accountSid ?? readEnv("TWILIO_ACCOUNT_SID");
    const authToken = config?.authToken ?? readEnv("TWILIO_AUTH_TOKEN");
    const from =
      message.senderId ?? config?.from ?? readEnv("TWILIO_FROM") ?? readEnv("SMS_SENDER_ID");
    const baseUrl =
      config?.apiBaseUrl ?? readEnv("TWILIO_API_BASE_URL") ?? "https://api.twilio.com";

    if (!accountSid) throw missingConfig("Twilio", "accountSid", "TWILIO_ACCOUNT_SID");
    if (!authToken) throw missingConfig("Twilio", "authToken", "TWILIO_AUTH_TOKEN");
    if (!from) throw missingConfig("Twilio", "from", "TWILIO_FROM");

    const url = new URL(`/2010-04-01/Accounts/${accountSid}/Messages.json`, baseUrl);
    const authorization = basicAuth(accountSid, authToken);

    const sendOne = async (to: string) => {
      const exchange = await request(
        url.toString(),
        {
          method: "POST",
          headers: {
            Authorization: authorization,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({ To: toE164(to), From: from, Body: message.message }).toString(),
        },
        [authToken, authorization]
      );
      if (!exchange.ok) {
        const body = asRecord(exchange.data);
        throw rejection("Twilio", exchange, body?.code, body?.message);
      }
      return exchange;
    };

    if (message.to.length === 1) {
      const exchange = await sendOne(message.to[0]);
      return {
        success: true,
        provider: "twilio",
        statusCode: exchange.status,
        data: exchange.data,
        messageId: messageId(asRecord(exchange.data)?.sid),
      };
    }

    // One failure must not hide which recipients were already sent to.
    const results: Array<{ to: string; ok: boolean; data?: unknown; error?: SmsErrorDetail }> = [];
    for (const to of message.to) {
      try {
        results.push({ to, ok: true, data: (await sendOne(to)).data });
      } catch (error) {
        if (!isSmsError(error)) throw error;
        results.push({ to, ok: false, error: error.detail });
      }
    }

    const failed = results.filter((result) => !result.ok);
    if (failed.length === 0) {
      return { success: true, provider: "twilio", statusCode: 200, data: results };
    }

    const first = failed[0].error!;
    const partial = failed.length < results.length;
    const detail = partial
      ? new SmsError(
          "PARTIAL_FAILURE",
          `Twilio failed for ${failed.length} of ${results.length} recipients. First error: ${first.message}`,
          { statusCode: 207 }
        ).detail
      : first;

    return {
      success: false,
      provider: "twilio",
      statusCode: detail.statusCode,
      error: detail.message,
      errorDetail: detail,
      data: results,
    };
  },
};
