/**
 * Why a send failed.
 *
 * - `INVALID_OPTIONS`, `INVALID_MESSAGE`: bad input
 * - `COUNTRY_NOT_ALLOWED`: a number is in a country you did not allow
 * - `COUNTRY_UNKNOWN`: a number's country cannot be determined
 * - `RECIPIENT_BLOCKED`: your own `recipientGuard` refused a number, or numbers
 *   were blocked for different reasons
 * - `MISSING_CONFIG`: a credential or setting is absent
 * - `UNSUPPORTED_PROVIDER`, `NOT_IMPLEMENTED`: unknown id, or a scaffold
 * - `AUTH_FAILED`: credentials or IP rejected
 * - `INSUFFICIENT_BALANCE`: top up the provider account
 * - `RATE_LIMITED`: slow down and retry
 * - `PROVIDER_UNAVAILABLE`: provider returned 5xx
 * - `PROVIDER_REJECTED`: provider refused the message
 * - `NETWORK_ERROR`, `TIMEOUT`, `INVALID_RESPONSE`: outcome unclear, it may have been sent
 * - `PARTIAL_FAILURE`: some recipients failed
 * - `UNKNOWN`: unexpected exception
 */
export type SmsErrorCode =
  | "INVALID_OPTIONS"
  | "INVALID_MESSAGE"
  | "COUNTRY_NOT_ALLOWED"
  | "COUNTRY_UNKNOWN"
  | "RECIPIENT_BLOCKED"
  | "MISSING_CONFIG"
  | "UNSUPPORTED_PROVIDER"
  | "NOT_IMPLEMENTED"
  | "NETWORK_ERROR"
  | "TIMEOUT"
  | "AUTH_FAILED"
  | "INSUFFICIENT_BALANCE"
  | "RATE_LIMITED"
  | "PROVIDER_UNAVAILABLE"
  | "PROVIDER_REJECTED"
  | "INVALID_RESPONSE"
  | "PARTIAL_FAILURE"
  | "UNKNOWN";

/** One number refused by `recipientGuard`. */
export type BlockedRecipient = {
  /** The number as given. */
  to: string;
  code: "COUNTRY_NOT_ALLOWED" | "COUNTRY_UNKNOWN" | "RECIPIENT_BLOCKED";
  /** Why it was refused, in words. */
  reason: string;
  /** ISO country code, when it could be determined. */
  country?: string;
};

/**
 * Structured description of a failure.
 *
 * @example
 * ```ts
 * import { createSms } from "sms-kit";
 *
 * const { errorDetail } = await createSms({ env }).send({ to: ["01712345678"], message: "Hi" });
 * if (errorDetail?.retryable) {
 *   // Safe to try again after a short wait.
 * }
 * ```
 */
export type SmsErrorDetail = {
  /** Stable code to branch on. */
  code: SmsErrorCode;
  /** Human-readable explanation. */
  message: string;
  /** True only for HTTP 429 and 503, where retrying should not send twice. */
  retryable: boolean;
  /** HTTP status, when there was a response. */
  statusCode?: number;
  /** The provider's own error code. */
  providerCode?: string;
  /** The provider's own error text. */
  providerMessage?: string;
  /** Which numbers were refused and why. Set when `recipientGuard` blocks a send. */
  blockedRecipients?: BlockedRecipient[];
};

type ErrorExtras = Pick<SmsErrorDetail, "statusCode" | "providerCode" | "providerMessage" | "blockedRecipients">;

/**
 * Error thrown by adapters. `send` turns it into `result.errorDetail`,
 * so callers of `send` do not need to catch it.
 *
 * @example
 * ```ts
 * import { SmsError } from "sms-kit";
 *
 * throw new SmsError("AUTH_FAILED", "API key rejected", { statusCode: 401 });
 * ```
 */
export class SmsError extends Error {
  /** Structured details of the failure. */
  readonly detail: SmsErrorDetail;

  /**
   * @param code - Stable error code.
   * @param message - Human-readable explanation. Do not include credentials.
   * @param extras - HTTP status and the provider's code and text.
   */
  constructor(code: SmsErrorCode, message: string, extras: ErrorExtras = {}) {
    super(message);
    this.name = "SmsError";
    // Retrying after a timeout or 500 could send the same SMS twice.
    const retryable =
      code === "RATE_LIMITED" ||
      (code === "PROVIDER_UNAVAILABLE" && extras.statusCode === 503);
    this.detail = { code, message, retryable, ...extras };
  }
}

// Checked by name: each CommonJS entry carries its own copy of the class.
/**
 * Type guard for {@link SmsError}. Prefer it to `instanceof`, which can fail across CommonJS entry points.
 *
 * @example
 * ```ts
 * import { isSmsError } from "sms-kit";
 *
 * try {
 *   // code inside a custom adapter
 * } catch (error) {
 *   if (isSmsError(error)) console.log(error.detail.code);
 * }
 * ```
 */
export function isSmsError(error: unknown): error is SmsError {
  return error instanceof Error && error.name === "SmsError" && "detail" in error;
}

export function codeFromStatus(status: number): SmsErrorCode {
  if (status === 401 || status === 403) return "AUTH_FAILED";
  if (status === 429) return "RATE_LIMITED";
  if (status >= 500) return "PROVIDER_UNAVAILABLE";
  return "PROVIDER_REJECTED";
}
