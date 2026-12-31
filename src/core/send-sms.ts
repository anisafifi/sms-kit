import type { SendSmsOptions, SmsProviderId, SmsResponse } from "../types";
import { getProviderAdapter, providerIds } from "../providers/registry";
import { dispatch, failure } from "./dispatch";
import { SmsError } from "./errors";

/** Picks a provider by id. Convenient, but bundles every provider. */
export async function sendSms<TProvider extends SmsProviderId>(
  options: SendSmsOptions<TProvider>
): Promise<SmsResponse> {
  const providerId = options?.provider;
  if (!providerId) {
    return failure("unknown", new SmsError("INVALID_OPTIONS", "Provider is required.").detail);
  }

  // includes(), so ids like "toString" do not match inherited properties.
  if (!providerIds.includes(providerId)) {
    const message = `Provider "${providerId}" is not supported. Use one of: ${providerIds.join(", ")}.`;
    return failure(providerId, new SmsError("UNSUPPORTED_PROVIDER", message).detail);
  }

  const { message, ...settings } = options;
  return dispatch(getProviderAdapter(providerId), message, settings);
}
