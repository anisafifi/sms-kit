import type {
  SendSmsOptions,
  SmsProviderId,
  SmsResponse,
} from "../types";
import { getProviderAdapter } from "../providers/registry";
import { dispatch } from "./dispatch";

/** Picks a provider by id. Convenient, but bundles every provider. */
export async function sendSms<TProvider extends SmsProviderId>(
  options: SendSmsOptions<TProvider>
): Promise<SmsResponse> {
  const providerId = options?.provider;
  if (!providerId) {
    return {
      success: false,
      provider: "unknown",
      error: "Provider is required.",
    };
  }

  const adapter = getProviderAdapter(providerId);
  if (!adapter) {
    return {
      success: false,
      provider: providerId,
      error: `Provider "${providerId}" is not supported.`,
    };
  }

  return dispatch(adapter, options.message, options.config, options.env);
}
