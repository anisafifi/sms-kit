import type { ProviderConfigMap, SmsMessage, SmsProviderId, SmsResponse } from "../types";
import type { SendSettings } from "./dispatch";
import { sendByProvider } from "./send-sms";

export type SmsOptions = Omit<SendSettings<never>, "config"> & {
  /** Default: the SMS_PROVIDER env value. */
  provider?: SmsProviderId;
  /** Settings per provider. Anything omitted is read from env. */
  providers?: { [K in SmsProviderId]?: ProviderConfigMap[K] };
};

export type Sms = {
  send(message: SmsMessage): Promise<SmsResponse>;
};

/** A client whose provider is chosen by configuration. Bundles every provider. */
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
