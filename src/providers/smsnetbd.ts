import type { ProviderAdapter, SmsNetBdConfig } from "../types";
import { createEnvReader } from "../core/env";
import { toBdFormat } from "../core/phone";
import type { SmsErrorCode } from "../core/errors";
import { asRecord, missingConfig, rejection, unreadable, messageId } from "../core/provider";

const ERROR_CODES: Record<string, SmsErrorCode> = {
  "403": "AUTH_FAILED",
  "405": "AUTH_FAILED",
  "417": "INSUFFICIENT_BALANCE",
};

/**
 * sms.net.bd adapter. Sends all recipients in one request. Supports scheduling.
 *
 * Env:
 * - `SMSNETBD_API_KEY` (required)
 * - `SMSNETBD_SENDER_ID`: optional
 *
 * @example
 * ```ts
 * import { createSmsClient } from "sms-kit";
 * import { smsnetbd } from "sms-kit/smsnetbd";
 *
 * const sms = createSmsClient({ adapter: smsnetbd, env });
 * await sms.send({ to: ["01712345678"], message: "Hello" });
 * ```
 */
export const smsnetbd: ProviderAdapter<SmsNetBdConfig> = {
  id: "smsnetbd",
  async send({ message, config, env, request }) {
    const readEnv = createEnvReader(env);
    const apiKey = config?.apiKey ?? readEnv("SMSNETBD_API_KEY");
    if (!apiKey) throw missingConfig("sms.net.bd", "apiKey", "SMSNETBD_API_KEY");

    // JSON.stringify drops the undefined fields.
    const payload = {
      api_key: apiKey,
      msg: message.message,
      to: message.to.map(toBdFormat).join(","),
      sender_id:
        message.senderId ??
        config?.senderId ??
        readEnv("SMSNETBD_SENDER_ID") ??
        readEnv("SMS_SENDER_ID"),
      schedule: config?.schedule ?? readEnv("SMSNETBD_SCHEDULE"),
      content_id: config?.contentId ?? readEnv("SMSNETBD_CONTENT_ID"),
    };

    const exchange = await request(
      config?.apiBaseUrl ?? readEnv("SMSNETBD_API_BASE_URL") ?? "https://api.sms.net.bd/sendsms",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      },
      [apiKey]
    );

    const body = asRecord(exchange.data);
    const code = body?.error;
    if (!exchange.ok) throw rejection("sms.net.bd", exchange, code, body?.msg);
    if (code === undefined) throw unreadable("sms.net.bd", exchange);
    if (Number(code) !== 0) {
      throw rejection("sms.net.bd", exchange, code, body?.msg, ERROR_CODES[String(code)] ?? "PROVIDER_REJECTED");
    }

    return {
      success: true,
      provider: "smsnetbd",
      statusCode: exchange.status,
      data: exchange.data,
      messageId: messageId(asRecord(body?.data)?.request_id),
    };
  },
};
