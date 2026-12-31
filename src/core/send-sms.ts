import type {
  ProviderConfigMap,
  SendSmsOptions,
  SmsMessage,
  SmsProviderId,
  SmsResponse,
} from "../types";
import { getProviderAdapter, providerIds } from "../providers/registry";
import { dispatch, failure, type SendSettings } from "./dispatch";
import { createEnvReader } from "./env";
import { SmsError } from "./errors";

type Options = Omit<SendSettings<never>, "config"> & {
  provider?: SmsProviderId;
  message: SmsMessage;
  config?:
    | ProviderConfigMap[SmsProviderId]
    | ((provider: SmsProviderId) => ProviderConfigMap[SmsProviderId] | undefined);
};

/** Shared by `sendSms` and `createSms`. */
export async function sendByProvider(options: Options): Promise<SmsResponse> {
  const invalid = (message: string) =>
    failure("unknown", new SmsError("INVALID_OPTIONS", message).detail);
  if (!options) return invalid("Options are required.");

  const { provider, message, config, ...settings } = options;
  let id: SmsProviderId | undefined;
  try {
    id = (provider ??
      createEnvReader(settings.env)("SMS_PROVIDER")?.trim().toLowerCase()) as
      | SmsProviderId
      | undefined;
  } catch (error) {
    return invalid(`Could not read SMS_PROVIDER: ${String(error)}`);
  }
  if (!id) return invalid("Provider is required. Pass `provider` or set SMS_PROVIDER.");

  // includes(), so ids like "toString" do not match inherited properties.
  if (!providerIds.includes(id)) {
    const text = `Provider "${id}" is not supported. Use one of: ${providerIds.join(", ")}.`;
    return failure(id, new SmsError("UNSUPPORTED_PROVIDER", text).detail);
  }

  return dispatch(getProviderAdapter(id), message, {
    ...settings,
    config: typeof config === "function" ? config(id) : config,
  });
}

/**
 * Sends one message without creating a client. Bundles every provider.
 *
 * @param options - Message, plus provider (or `SMS_PROVIDER`), config, env, logger and timeout.
 * @returns The result. The promise never rejects: check `success`.
 *
 * @example
 * ```ts
 * import { sendSms } from "sms-kit";
 *
 * const result = await sendSms({
 *   provider: "bulksmsbd",
 *   message: { to: ["01712345678"], message: "Hello" },
 *   env,
 * });
 * if (!result.success) console.error(result.error);
 * ```
 */
export function sendSms<TProvider extends SmsProviderId>(
  options: SendSmsOptions<TProvider>
): Promise<SmsResponse> {
  return sendByProvider(options);
}
