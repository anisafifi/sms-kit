import { SmsError } from "./errors";
import { parseBody, redact } from "./http";
import type { Logger } from "./logger";

/** Exactly what the provider returned. */
export type ProviderResponse = {
  status: number;
  statusText: string;
  ok: boolean;
  headers: Record<string, string>;
  /** Unmodified response text. */
  body: string;
};

export type Exchange = ProviderResponse & { data: unknown };

export type RequestFn = (
  url: string,
  init: RequestInit,
  /** Values to keep out of logs and error messages. */
  secrets?: string[]
) => Promise<Exchange>;

export function createTransport(logger: Logger, timeoutMs: number) {
  const responses: ProviderResponse[] = [];

  const request: RequestFn = async (url, init, secrets = []) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const started = Date.now();
    // The query string can carry the API key, so it is never logged.
    const target = redact(url.split("?")[0], secrets);
    logger.log("debug", "Request", { method: init.method, url: target });

    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      const body = await res.text();
      const response: ProviderResponse = {
        status: res.status,
        statusText: res.statusText,
        ok: res.ok,
        headers: Object.fromEntries(res.headers),
        body,
      };
      responses.push(response);
      logger.log("debug", "Response", {
        status: res.status,
        durationMs: Date.now() - started,
        ...(logger.mode === "development" && { body: redact(body, secrets) }),
      });
      return { ...response, data: parseBody(body) };
    } catch (error) {
      if (controller.signal.aborted) {
        throw new SmsError(
          "TIMEOUT",
          `No response from ${target} within ${timeoutMs} ms. The message may or may not have been sent.`
        );
      }
      const reason = error instanceof Error ? error.message : String(error);
      const cause = (error as { cause?: { message?: string } } | null)?.cause?.message;
      throw new SmsError(
        "NETWORK_ERROR",
        redact(
          `Could not complete the request to ${target}: ${reason}${cause ? ` (${cause})` : ""}`,
          secrets
        )
      );
    } finally {
      clearTimeout(timer);
    }
  };

  return { request, responses };
}
