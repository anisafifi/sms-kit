import type { ProviderAdapter, SmsMessage, SmsResponse } from "../types";
import { dispatch, type SendSettings } from "./dispatch";

export type SmsClientOptions<TConfig> = SendSettings<TConfig> & {
  adapter: ProviderAdapter<TConfig>;
};

export type SmsClient = {
  send(message: SmsMessage): Promise<SmsResponse>;
};

/** Tree-shakable entry point: only the adapter you pass is bundled. */
export function createSmsClient<TConfig>(
  options: SmsClientOptions<TConfig>
): SmsClient {
  const { adapter, ...settings } = options;
  return { send: (message) => dispatch(adapter, message, settings) };
}
