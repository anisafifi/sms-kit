import type { MimSmsConfig, ProviderAdapter } from "../types";
import { createEnvReader } from "../core/env";
import { toBdFormat } from "../core/phone";
import { basicAuth } from "../core/http";
import { asRecord, missingConfig, rejection, unreadable, messageId } from "../core/provider";

/**
 * MiMSMS adapter. Sends all recipients in one request.
 *
 * Env:
 * - `MIMSMS_USERNAME` (required)
 * - `MIMSMS_API_KEY` (required)
 * - `MIMSMS_SENDER_NAME` (required)
 *
 * @example
 * ```ts
 * import { createSmsClient } from "sms-kit";
 * import { mimsms } from "sms-kit/mimsms";
 *
 * const sms = createSmsClient({ adapter: mimsms, env });
 * await sms.send({ to: ["01712345678"], message: "Hello" });
 * ```
 */
export const mimsms: ProviderAdapter<MimSmsConfig> = {
  id: "mimsms",
  async send({ message, config, env, request }) {
    const readEnv = createEnvReader(env);
    const username = config?.username ?? readEnv("MIMSMS_USERNAME");
    const apiKey = config?.apiKey ?? readEnv("MIMSMS_API_KEY");
    const senderName =
      message.senderId ??
      config?.senderName ??
      config?.senderId ??
      readEnv("MIMSMS_SENDER_NAME") ??
      readEnv("MIMSMS_SENDER_ID") ??
      readEnv("SMS_SENDER_ID");

    if (!username) throw missingConfig("MiMSMS", "username", "MIMSMS_USERNAME");
    if (!apiKey) throw missingConfig("MiMSMS", "apiKey", "MIMSMS_API_KEY");
    if (!senderName) throw missingConfig("MiMSMS", "senderName", "MIMSMS_SENDER_NAME");

    const path =
      message.to.length > 1
        ? config?.oneToManyEndpoint ??
          readEnv("MIMSMS_ONE_TO_MANY_ENDPOINT") ??
          "/api/SmsSending/OneToMany"
        : config?.singleEndpoint ?? readEnv("MIMSMS_SINGLE_ENDPOINT") ?? "/api/SmsSending/SMS";
    const baseUrl =
      config?.apiBaseUrl ?? readEnv("MIMSMS_API_BASE_URL") ?? "https://api.mimsms.com";
    const authorization = basicAuth(username, apiKey);

    const exchange = await request(
      new URL(path, baseUrl).toString(),
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: authorization,
        },
        body: JSON.stringify({
          UserName: username,
          Apikey: apiKey,
          MobileNumber: message.to.map(toBdFormat).join(","),
          CampaignId: config?.campaignId ?? readEnv("MIMSMS_CAMPAIGN_ID") ?? null,
          SenderName: senderName,
          TransactionType:
            config?.transactionType ?? readEnv("MIMSMS_TRANSACTION_TYPE") ?? "T",
          Message: message.message,
        }),
      },
      [apiKey, authorization]
    );

    const body = asRecord(exchange.data);
    const providerMessage = body?.responseResult ?? body?.message;
    if (!exchange.ok) throw rejection("MiMSMS", exchange, body?.statusCode, providerMessage);
    if (!body) throw unreadable("MiMSMS", exchange);

    // Failures can arrive with HTTP 200.
    const rejected =
      body.statusCode !== undefined
        ? String(body.statusCode) !== "200"
        : typeof body.status === "string" && body.status.toLowerCase() !== "success";
    if (rejected) {
      throw rejection("MiMSMS", exchange, body.statusCode, providerMessage, "PROVIDER_REJECTED");
    }

    return {
      success: true,
      provider: "mimsms",
      statusCode: exchange.status,
      data: exchange.data,
      messageId: messageId(body.trxnId),
    };
  },
};
