import { createEnvReader, type EnvSource } from "./env";
import {
  isSmsError,
  SmsError,
  type BlockedRecipient,
  type SmsErrorDetail,
} from "./errors";
import { createLogger, maskRecipient, type LoggerOptions } from "./logger";
import { parseBody } from "./http";
import { createTransport } from "./transport";
import type {
  ProviderAdapter,
  RecipientGuard,
  SmsMessage,
  SmsResponse,
} from "../types";
import { normalizeRecipients, validateMessage } from "./validation";

/** Settings shared by every way of sending. */
export type SendSettings<TConfig> = {
  /** Provider settings. Anything omitted is read from env. */
  config?: TConfig;
  /** Where to read settings from, before the runtime env. See {@link EnvSource}. */
  env?: EnvSource;
  /** `true`, `false` or {@link LoggerOptions}. Default: on only if `SMS_KIT_LOG=true`. */
  logger?: boolean | LoggerOptions;
  /**
   * Checked for every recipient before anything is sent. One blocked number
   * stops the whole message. See `allowCountries` in `sms-kit/countries`.
   */
  recipientGuard?: RecipientGuard;
  /** Time limit per HTTP request in milliseconds. Default: `30000`. */
  timeoutMs?: number;
};

export function failure(
  provider: SmsResponse["provider"],
  detail: SmsErrorDetail
): SmsResponse {
  return {
    success: false,
    provider,
    error: detail.message,
    errorDetail: detail,
    statusCode: detail.statusCode,
  };
}

/** Validates, normalizes and sends. Never rejects. */
export async function dispatch<TConfig>(
  adapter: ProviderAdapter<TConfig>,
  message: SmsMessage,
  settings: SendSettings<TConfig> = {}
): Promise<SmsResponse> {
  const { config, env, timeoutMs = 30_000 } = settings;
  let responses: SmsResponse["responses"];

  try {
    const logger = createLogger(settings.logger, createEnvReader(env));
    const done = (result: SmsResponse): SmsResponse => {
      logger.log(
        result.success ? "info" : "error",
        result.success ? "SMS accepted" : "SMS failed",
        {
          provider: adapter.id,
          statusCode: result.statusCode,
          code: result.errorDetail?.code,
          // Provider text can echo numbers, so only development logs it.
          ...(logger.mode === "development" && { error: result.error }),
        }
      );
      return result;
    };

    const invalid = validateMessage(message);
    if (invalid) {
      return done(failure(adapter.id, new SmsError("INVALID_MESSAGE", invalid).detail));
    }

    const to = normalizeRecipients(message.to);
    const blocked: BlockedRecipient[] = [];
    for (const number of to) {
      const verdict = settings.recipientGuard?.(number, adapter.id);
      if (!verdict) continue;
      blocked.push(
        typeof verdict === "string"
          ? { to: number, code: "RECIPIENT_BLOCKED", reason: verdict }
          : { ...verdict, to: number }
      );
    }
    if (blocked.length > 0) {
      // One shared code when every number failed for the same reason.
      const code = blocked.every((item) => item.code === blocked[0].code)
        ? blocked[0].code
        : "RECIPIENT_BLOCKED";
      const shown = blocked
        .slice(0, 5)
        .map((item) => `${maskRecipient(item.to)}: ${item.reason}`);
      if (blocked.length > shown.length) shown.push(`and ${blocked.length - shown.length} more`);
      const scope = to.length > 1 ? ` to any of the ${to.length} recipients` : "";
      const text = `Message not sent${scope}. ${shown.join("; ")}`;
      return done(
        failure(adapter.id, new SmsError(code, text, { blockedRecipients: blocked }).detail)
      );
    }

    const transport = createTransport(logger, timeoutMs);
    responses = transport.responses;
    logger.log("info", "Sending SMS", {
      provider: adapter.id,
      to: to.map(maskRecipient),
      length: message.message.length,
    });

    try {
      const result = await adapter.send({
        message: { ...message, to },
        config,
        env,
        request: transport.request,
      });
      return done({ ...result, responses });
    } catch (error) {
      const detail = isSmsError(error)
        ? error.detail
        : new SmsError(
            "UNKNOWN",
            error instanceof Error && error.message
              ? error.message
              : `${adapter.id} adapter threw: ${String(error)}`
          ).detail;
      // Failed results still expose the parsed body as `data`.
      const last = transport.responses.at(-1);
      return done({
        ...failure(adapter.id, detail),
        data: last && parseBody(last.body),
        responses,
      });
    }
  } catch (error) {
    // e.g. a custom env function that throws.
    const reason = error instanceof Error ? error.message : String(error);
    return {
      ...failure(adapter.id, new SmsError("UNKNOWN", `Could not prepare the message: ${reason}`).detail),
      responses,
    };
  }
}
