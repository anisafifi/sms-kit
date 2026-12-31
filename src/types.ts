import type { SendSettings } from "./core/dispatch";
import type { EnvSource } from "./core/env";
import type { SmsErrorDetail } from "./core/errors";
import type { ProviderResponse, RequestFn } from "./core/transport";

export type SmsProviderId =
  | "twilio"
  | "messagebird"
  | "smsto"
  | "textlocal"
  | "bulksms"
  | "mimsms"
  | "smsnetbd"
  | "bulksmsbd"
  | "automas";

export type SmsResponseProvider = SmsProviderId | "unknown";

export type SmsMessage = {
  to: string[];
  message: string;
  senderId?: string;
};

export type TwilioConfig = {
  accountSid?: string;
  authToken?: string;
  from?: string;
  apiBaseUrl?: string;
};

export type MessageBirdConfig = {
  accessKey?: string;
  originator?: string;
  apiBaseUrl?: string;
};

export type SmsToConfig = {
  apiKey?: string;
  senderId?: string;
  apiBaseUrl?: string;
};

export type TextlocalConfig = {
  apiKey?: string;
  sender?: string;
  apiBaseUrl?: string;
};

export type BulkSmsConfig = {
  tokenId?: string;
  tokenSecret?: string;
  apiBaseUrl?: string;
};

export type MimSmsConfig = {
  username?: string;
  apiKey?: string;
  senderName?: string;
  senderId?: string;
  transactionType?: "T" | "P" | "D";
  campaignId?: string | null;
  apiBaseUrl?: string;
  singleEndpoint?: string;
  oneToManyEndpoint?: string;
};

export type SmsNetBdConfig = {
  apiKey?: string;
  senderId?: string;
  schedule?: string;
  contentId?: string;
  apiBaseUrl?: string;
};

export type BulkSmsBdConfig = {
  apiKey?: string;
  senderId?: string;
  apiBaseUrl?: string;
};

export type AutomasConfig = {
  apiKey?: string;
  senderId?: string;
  apiBaseUrl?: string;
};

export type ProviderConfigMap = {
  twilio: TwilioConfig;
  messagebird: MessageBirdConfig;
  smsto: SmsToConfig;
  textlocal: TextlocalConfig;
  bulksms: BulkSmsConfig;
  mimsms: MimSmsConfig;
  smsnetbd: SmsNetBdConfig;
  bulksmsbd: BulkSmsBdConfig;
  automas: AutomasConfig;
};

export type SendSmsOptions<TProvider extends SmsProviderId = SmsProviderId> =
  SendSettings<ProviderConfigMap[TProvider]> & {
    /** Default: the SMS_PROVIDER env value. */
    provider?: TProvider;
    message: SmsMessage;
  };

export type SmsResponse = {
  success: boolean;
  provider: SmsResponseProvider;
  data?: unknown;
  /** Human-readable reason, same as `errorDetail.message`. */
  error?: string;
  errorDetail?: SmsErrorDetail;
  statusCode?: number;
  /** The provider's id for the message, when it returns one. */
  messageId?: string;
  /** Exact provider responses, one per HTTP request. */
  responses?: ProviderResponse[];
};

export type ProviderSendOptions<TConfig> = {
  message: SmsMessage;
  config?: TConfig;
  env?: EnvSource;
  /** Use instead of `fetch` for timeouts, logging and response capture. */
  request: RequestFn;
};

export type ProviderAdapter<TConfig> = {
  id: SmsProviderId;
  send(options: ProviderSendOptions<TConfig>): Promise<SmsResponse>;
};
