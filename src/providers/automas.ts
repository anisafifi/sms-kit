import type { AutomasConfig, ProviderAdapter } from "../types";
import { createEnvReader } from "../core/env";
import { toBdFormat } from "../core/phone";
import { asRecord, missingConfig, rejection, unreadable } from "../core/provider";

/**
 * Automas adapter. Sends all recipients in one request. Returns no `messageId`.
 *
 * Env:
 * - `AUTOMAS_API_KEY` (required)
 * - `AUTOMAS_SENDER_ID`: optional
 *
 * @example
 * ```ts
 * import { createSmsClient } from "sms-kit";
 * import { automas } from "sms-kit/automas";
 *
 * const sms = createSmsClient({ adapter: automas, env });
 * await sms.send({ to: ["01712345678"], message: "Hello" });
 * ```
 */
export const automas: ProviderAdapter<AutomasConfig> = {
  id: "automas",
  async send({ message, config, env, request }) {
    const readEnv = createEnvReader(env);
    const apiKey = config?.apiKey ?? readEnv("AUTOMAS_API_KEY");
    if (!apiKey) throw missingConfig("Automas", "apiKey", "AUTOMAS_API_KEY");

    const params = new URLSearchParams({
      api_key: apiKey,
      to: message.to.map(toBdFormat).join(","),
      message: message.message,
    });
    const senderId =
      message.senderId ??
      config?.senderId ??
      readEnv("AUTOMAS_SENDER_ID") ??
      readEnv("SMS_SENDER_ID");
    if (senderId) params.set("sender_id", senderId);

    const baseUrl =
      config?.apiBaseUrl ?? readEnv("AUTOMAS_API_BASE_URL") ?? "https://api.automas.sms.com";

    const exchange = await request(
      `${baseUrl.replace(/\/$/, "")}/sms/send?${params}`,
      { method: "GET" },
      [apiKey]
    );

    const body = asRecord(exchange.data);
    const code = body?.error;
    if (!exchange.ok) throw rejection("Automas", exchange, code, body?.msg);
    if (code === undefined) throw unreadable("Automas", exchange);
    if (code !== 0) throw rejection("Automas", exchange, code, body?.msg, "PROVIDER_REJECTED");

    return { success: true, provider: "automas", statusCode: exchange.status, data: exchange.data };
  },
};
