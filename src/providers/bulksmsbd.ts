import type { BulkSmsBdConfig, ProviderAdapter } from "../types";
import { createEnvReader } from "../core/env";
import { toBdFormat } from "../core/phone";
import type { SmsErrorCode } from "../core/errors";
import { asRecord, missingConfig, rejection, unreadable, messageId } from "../core/provider";

const ERROR_CODES: Record<string, SmsErrorCode> = {
  "1007": "INSUFFICIENT_BALANCE",
  "1011": "AUTH_FAILED", // user not found
  "1032": "AUTH_FAILED", // IP not whitelisted
};

/**
 * BulkSMSBD adapter. Sends all recipients in one request.
 *
 * Env:
 * - `BULKSMSBD_API_KEY` (required)
 * - `BULKSMSBD_SENDER_ID` (required)
 *
 * @example
 * ```ts
 * import { createSmsClient } from "sms-kit";
 * import { bulksmsbd } from "sms-kit/bulksmsbd";
 *
 * const sms = createSmsClient({ adapter: bulksmsbd, env });
 * await sms.send({ to: ["01712345678"], message: "Hello" });
 * ```
 */
export const bulksmsbd: ProviderAdapter<BulkSmsBdConfig> = {
  id: "bulksmsbd",
  async send({ message, config, env, request }) {
    const readEnv = createEnvReader(env);
    const apiKey = config?.apiKey ?? readEnv("BULKSMSBD_API_KEY");
    const senderId =
      message.senderId ??
      config?.senderId ??
      readEnv("BULKSMSBD_SENDER_ID") ??
      readEnv("SMS_SENDER_ID");
    const url =
      config?.apiBaseUrl ??
      readEnv("BULKSMSBD_API_BASE_URL") ??
      "http://bulksmsbd.net/api/smsapi";

    if (!apiKey) throw missingConfig("BulkSMSBD", "apiKey", "BULKSMSBD_API_KEY");
    if (!senderId) throw missingConfig("BulkSMSBD", "senderId", "BULKSMSBD_SENDER_ID");

    const exchange = await request(
      url,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          api_key: apiKey,
          type: "text",
          number: message.to.map(toBdFormat).join(","),
          senderid: senderId,
          message: message.message,
        }).toString(),
      },
      [apiKey]
    );

    const body = asRecord(exchange.data);
    const code = body?.response_code;
    const text = body?.error_message || body?.success_message;
    if (!exchange.ok) throw rejection("BulkSMSBD", exchange, code, text);
    if (code === undefined) throw unreadable("BulkSMSBD", exchange);
    if (Number(code) !== 202) {
      throw rejection("BulkSMSBD", exchange, code, text, ERROR_CODES[String(code)] ?? "PROVIDER_REJECTED");
    }

    return {
      success: true,
      provider: "bulksmsbd",
      statusCode: exchange.status,
      data: exchange.data,
      messageId: messageId(body?.message_id),
    };
  },
};
