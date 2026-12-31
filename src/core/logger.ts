import type { EnvReader } from "./env";

/** Log severity, lowest first. */
export type LogLevel = "debug" | "info" | "warn" | "error";
/** Development logs more detail than production. */
export type LogMode = "development" | "production";

/** One log record passed to a {@link LoggerOptions.sink}. */
export type LogEntry = {
  /** Severity. */
  level: LogLevel;
  /** What happened. */
  message: string;
  /** Mode the logger is in. */
  mode: LogMode;
  /** ISO 8601 time. */
  timestamp: string;
  /** Details such as provider, status and masked recipients. */
  context: Record<string, unknown>;
};

/**
 * Logger settings.
 *
 * @example
 * ```ts
 * import { createSms } from "sms-kit";
 *
 * const sms = createSms({
 *   logger: {
 *     mode: "production",
 *     level: "info",
 *     sink: (entry) => console.log(entry.message, entry.context),
 *   },
 * });
 * ```
 */
export type LoggerOptions = {
  /** Defaults to true when an options object is given. */
  enabled?: boolean;
  /** Minimum level. Default: "debug" in development, "warn" in production. */
  level?: LogLevel;
  /** Default: SMS_KIT_ENV, then NODE_ENV, then "production". */
  mode?: LogMode;
  /** Send entries to your own logging system instead of the console. */
  sink?: (entry: LogEntry) => void;
};

export type Logger = {
  mode: LogMode;
  log(level: LogLevel, message: string, context?: Record<string, unknown>): void;
};

const WEIGHT: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };

function consoleSink(entry: LogEntry): void {
  const { level, message, mode, context } = entry;
  // Production: one JSON line per entry, for log drains.
  if (mode === "production") console[level](JSON.stringify(entry));
  else console[level](`[sms-kit] ${message}`, context);
}

export function createLogger(
  option: boolean | LoggerOptions | undefined,
  readEnv: EnvReader
): Logger {
  const settings = typeof option === "object" ? option : {};
  const enabled =
    typeof option === "boolean"
      ? option
      : option
        ? option.enabled !== false
        : readEnv("SMS_KIT_LOG") === "true";

  const envMode = readEnv("SMS_KIT_ENV") ?? readEnv("NODE_ENV");
  const mode =
    settings.mode ?? (envMode === "development" ? "development" : "production");
  const minimum = WEIGHT[settings.level ?? (mode === "development" ? "debug" : "warn")];
  const sink = settings.sink ?? consoleSink;

  return {
    mode,
    log(level, message, context = {}) {
      if (!enabled || WEIGHT[level] < minimum) return;
      try {
        sink({ level, message, mode, timestamp: new Date().toISOString(), context });
      } catch {
        // A broken log sink must never fail a send.
      }
    },
  };
}

/** Keeps the last four digits. */
export function maskRecipient(recipient: string): string {
  return recipient.length <= 4 ? "****" : `****${recipient.slice(-4)}`;
}
