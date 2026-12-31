import type { ProviderConfigMap, SmsMessage, SmsProviderId, SmsResponse } from "../types";
import type { SendSettings } from "./dispatch";
import { sendByProvider } from "./send-sms";

/** Options for {@link createSms}. */
export type SmsOptions = Omit<SendSettings<never>, "config"> & {
  /** Provider to use. Default: the `SMS_PROVIDER` env value. */
  provider?: SmsProviderId;
  /** Settings per provider. Anything omitted is read from env. */
  providers?: { [K in SmsProviderId]?: ProviderConfigMap[K] };
};

/** A client whose provider is chosen by configuration. */
export type Sms = {
  /** Sends a message. Never rejects: check `success`. */
  send(message: SmsMessage): Promise<SmsResponse>;
};

/**
 * Creates a client you can point at another provider without changing code:
 * set `SMS_PROVIDER`. Bundles every provider.
 *
 * @param options - All optional. With none, everything comes from the runtime env.
 * @returns A client with a `send` method.
 *
 * @example
 * Choose the provider through env (on Workers, pass the handler's `env`):
 * ```ts
 * import { createSms } from "sms-kit";
 *
 * const sms = createSms({ env });
 * await sms.send({ to: ["01712345678"], message: "Hello" });
 * ```
 *
 * @example
 * Or in code, with settings per provider:
 * ```ts
 * import { createSms } from "sms-kit";
 *
 * const sms = createSms({
 *   provider: "twilio",
 *   providers: { twilio: { from: "+15005550006" } },
 *   logger: true,
 * });
 * ```
 */
export function createSms(options: SmsOptions = {}): Sms {
  const { providers, ...settings } = options;
  return {
    send: (message) =>
      sendByProvider({
        ...settings,
        message,
        config: (provider) => providers?.[provider],
      }),
  };
}
