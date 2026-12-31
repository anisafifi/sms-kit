import type { ProviderAdapter, ProviderConfigMap, SmsProviderId } from "../types";
import { automas } from "./automas";
import { bulksms } from "./bulksms";
import { bulksmsbd } from "./bulksmsbd";
import { messagebird } from "./messagebird";
import { mimsms } from "./mimsms";
import { smsnetbd } from "./smsnetbd";
import { smsto } from "./smsto";
import { textlocal } from "./textlocal";
import { twilio } from "./twilio";

const providers: {
  [K in SmsProviderId]: ProviderAdapter<ProviderConfigMap[K]>;
} = {
  twilio,
  messagebird,
  smsto,
  textlocal,
  bulksms,
  mimsms,
  smsnetbd,
  bulksmsbd,
  automas,
};

/**
 * Returns the adapter for an id. Bundles every provider.
 *
 * @example
 * ```ts
 * import { createSmsClient, getProviderAdapter } from "sms-kit";
 *
 * const sms = createSmsClient({ adapter: getProviderAdapter("twilio") });
 * ```
 */
export function getProviderAdapter<TProvider extends SmsProviderId>(
  providerId: TProvider
): ProviderAdapter<ProviderConfigMap[TProvider]> {
  return providers[providerId];
}

// A literal rather than Object.keys(providers), so importing the ids
// does not drag every adapter into the bundle.
/** Every provider id, including scaffolds. */
export const providerIds: SmsProviderId[] = [
  "twilio",
  "messagebird",
  "smsto",
  "textlocal",
  "bulksms",
  "mimsms",
  "smsnetbd",
  "bulksmsbd",
  "automas",
];
