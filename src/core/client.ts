import type { ProviderAdapter, SmsMessage, SmsResponse } from "../types";
import { dispatch, type SendSettings } from "./dispatch";

/** Options for {@link createSmsClient}. */
export type SmsClientOptions<TConfig> = SendSettings<TConfig> & {
  /** The provider to send with, e.g. `twilio`. */
  adapter: ProviderAdapter<TConfig>;
};

/** A client bound to one provider. */
export type SmsClient = {
  /** Sends a message. Never rejects: check `success`. */
  send(message: SmsMessage): Promise<SmsResponse>;
};

/**
 * Creates a client for one provider. Only that provider is bundled.
 *
 * Use {@link createSms} instead to choose the provider through env.
 *
 * @param options - Adapter, plus optional config, env, logger and timeout.
 * @returns A client with a `send` method.
 *
 * @example
 * ```ts
 * import { createSmsClient } from "sms-kit";
 * import { twilio } from "sms-kit/twilio";
 *
 * const sms = createSmsClient({ adapter: twilio, env });
 * const result = await sms.send({ to: ["+8801712345678"], message: "Hello" });
 * ```
 */
export function createSmsClient<TConfig>(
  options: SmsClientOptions<TConfig>
): SmsClient {
  const { adapter, ...settings } = options;
  return { send: (message) => dispatch(adapter, message, settings) };
}
