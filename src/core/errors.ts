export type SmsErrorCode =
  | "INVALID_OPTIONS"
  | "INVALID_MESSAGE"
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

export type SmsErrorDetail = {
  code: SmsErrorCode;
  message: string;
  /** True only when the provider clearly did not accept the message. */
  retryable: boolean;
  statusCode?: number;
  /** The provider's own error code and text, when it sent them. */
  providerCode?: string;
  providerMessage?: string;
};

type ErrorExtras = Pick<SmsErrorDetail, "statusCode" | "providerCode" | "providerMessage">;

export class SmsError extends Error {
  readonly detail: SmsErrorDetail;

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
export function isSmsError(error: unknown): error is SmsError {
  return error instanceof Error && error.name === "SmsError" && "detail" in error;
}

export function codeFromStatus(status: number): SmsErrorCode {
  if (status === 401 || status === 403) return "AUTH_FAILED";
  if (status === 429) return "RATE_LIMITED";
  if (status >= 500) return "PROVIDER_UNAVAILABLE";
  return "PROVIDER_REJECTED";
}
