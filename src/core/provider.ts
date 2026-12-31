// Small helpers shared by the adapters.
import { codeFromStatus, SmsError, type SmsErrorCode } from "./errors";
import type { Exchange } from "./transport";

export function missingConfig(provider: string, field: string, envName: string): SmsError {
  return new SmsError(
    "MISSING_CONFIG",
    `${provider} ${field} is missing. Provide ${field} or set ${envName}.`
  );
}

export function asRecord(data: unknown): Record<string, unknown> | undefined {
  return typeof data === "object" && data !== null && !Array.isArray(data)
    ? (data as Record<string, unknown>)
    : undefined;
}

export function messageId(value: unknown): string | undefined {
  return typeof value === "string" || typeof value === "number" ? String(value) : undefined;
}

/** Builds an error that quotes the provider's own code and text. */
export function rejection(
  provider: string,
  exchange: Exchange,
  providerCode?: unknown,
  providerMessage?: unknown,
  code: SmsErrorCode = codeFromStatus(exchange.status)
): SmsError {
  const text =
    typeof providerMessage === "string" && providerMessage
      ? providerMessage
      : exchange.body.slice(0, 200) || exchange.statusText || "empty response";
  const shown = providerCode === undefined ? "" : `, code ${String(providerCode)}`;
  return new SmsError(code, `${provider} rejected the request (HTTP ${exchange.status}${shown}): ${text}`, {
    statusCode: exchange.status,
    providerCode: providerCode === undefined ? undefined : String(providerCode),
    providerMessage: text,
  });
}

export function unreadable(provider: string, exchange: Exchange): SmsError {
  return new SmsError(
    "INVALID_RESPONSE",
    `${provider} returned an unrecognized response (HTTP ${exchange.status}). The message may or may not have been sent.`,
    { statusCode: exchange.status, providerMessage: exchange.body.slice(0, 200) }
  );
}
