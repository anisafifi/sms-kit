# SMS Kit - Multi-Provider SMS Sender

An easy-to-use SMS sender with a unified API for multiple providers. This kit focuses on a clean, dependency-free core and lets you plug provider credentials via config or environment variables.

## Installation

```sh
npm install sms-kit
# or
bun add sms-kit
```

## Importing the Module

```ts
import { sendSms } from "sms-kit";
```

## Usage

You can send SMS messages by calling the `sendSms` function with a `provider` and `message` object.

### **`sendSms` function**

```typescript
sendSms({
  provider: "twilio", // Choose a provider id
  message: {
    to: ["+8801712345678"], // Recipients in international format
    message: "Hello from sms-kit!",
    senderId: "MyBrand", // Optional override
  },
  config: {
    accountSid: "your_twilio_sid",
    authToken: "your_twilio_token",
    from: "+15005550006",
  },
});
```

### Example:

```typescript
import { sendSms } from "sms-kit";

// Send an SMS message
sendSms({
  provider: "smsto",
  message: {
    to: ["+8801712345678"],
    message: "Hello from sms-kit!",
  },
  config: {
    apiKey: "your_smsto_key",
    senderId: "MyBrand",
  },
}).then((response) => {
  console.log("SMS Response:", response);
});
```

## Switching Providers

```ts
import { createSms } from "sms-kit";

const sms = createSms({ env });
await sms.send({ to: ["01712345678"], message: "Hello" });
```

```env
SMS_PROVIDER=bulksmsbd
SMS_SENDER_ID=MyBrand

# Keep credentials for each provider you might use
BULKSMSBD_API_KEY=...
SMSNETBD_API_KEY=...
```

Change `SMS_PROVIDER` to switch; the code stays the same. You can also pass `provider` and per-provider settings:

```ts
createSms({ provider: "twilio", providers: { twilio: { from: "+15005550006" } }, env });
```

What stays the same across providers:

- The call, the result shape, error codes and logging.
- `messageId`, where the provider returns one (not Automas).
- Sender: `message.senderId`, then provider config, then the provider's env name, then `SMS_SENDER_ID`.
- Bangladeshi numbers: `01XXXXXXXXX`, `8801XXXXXXXXX` and `+8801XXXXXXXXX` work with the four Bangladeshi gateways. Twilio accepts the last two. Use `+` and the country code for other countries.

What can still differ: approved sender IDs, message length and Unicode pricing, coverage, and scheduling options. `messagebird`, `smsto`, `textlocal` and `bulksms` cannot send yet.

`createSms` and `sendSms` bundle every provider. For a smaller bundle, use `createSmsClient`.

## Limit Destination Countries

SMS prices depend on the destination. The optional helper blocks countries you did not list.

```sh
bun add libphonenumber-js
```

```ts
import { createSms } from "sms-kit";
import { allowCountries } from "sms-kit/countries";

const sms = createSms({ env, recipientGuard: allowCountries(["BD"]) });
// or: allowCountries(env.SMS_ALLOWED_COUNTRIES)  // "BD,IN"
```

- `recipientGuard` works with `createSms`, `createSmsClient` and `sendSms`.
- If any recipient is blocked, nothing is sent. `error` explains why, for example:
  `Message not sent. ****3456: United Kingdom (GB) is not an allowed country. Allowed: Bangladesh (BD).`
- `errorDetail.code` is `COUNTRY_NOT_ALLOWED` or `COUNTRY_UNKNOWN`, and `errorDetail.blockedRecipients` lists each number with its reason. Those numbers are not masked.
- Numbers without a country code are blocked. Bangladeshi `8801…` is accepted, and `01…` too except with Twilio.
- An empty or unknown country list throws when the guard is created.
- Without `recipientGuard`, every country is allowed.

This limits where messages go, not how many are sent. For public forms such as OTP, also rate limit requests.

## Tree Shaking

`sendSms` picks a provider by id, so it bundles all of them. To bundle only the one you use:

```ts
import { createSmsClient } from "sms-kit";
import { twilio } from "sms-kit/twilio";

const sms = createSmsClient({ adapter: twilio });
await sms.send({ to: ["+8801712345678"], message: "Hello" });
```

## Edge Runtimes

The package uses only web-standard APIs. Pass your runtime's env as `env`:

```ts
import { createSmsClient } from "sms-kit";
import { twilio } from "sms-kit/twilio";

// Cloudflare Workers
export default {
  async fetch(request: Request, env: Record<string, unknown>) {
    const sms = createSmsClient({ adapter: twilio, env });
    return Response.json(await sms.send({ to: ["+8801712345678"], message: "Hello" }));
  },
};
```

### Where values come from

Each value is taken from the first place that has it:

1. `config`
2. `env` (if you pass an array, in array order)
3. The runtime: `process.env`, `Bun.env`, `Netlify.env`, then `Deno.env`

Empty strings count as unset. `env` works with both `createSmsClient` and `sendSms`.

| Runtime | What to pass |
| --- | --- |
| Node, Bun, Deno, Netlify, AWS Lambda | nothing |
| Cloudflare Workers | the handler's `env` |
| Hono | `c.env` |
| Vite, Astro | `import.meta.env` |
| SvelteKit | `env` from `$env/dynamic/private` |
| Fastly Compute | `env` from `fastly:env` |
| Anything else | an object, a `(key) => value` function, or anything with `get(key)` |

```ts
// Layer several sources; the first match wins.
createSmsClient({ adapter: twilio, env: [tenantSettings, env] });
```

Values that the tenant source lacks are still taken from later sources and the runtime.

Secret stores with async reads are not read automatically. Await them and pass the result:

```ts
createSmsClient({
  adapter: twilio,
  env: [{ TWILIO_AUTH_TOKEN: await env.TWILIO_TOKEN.get() }, env],
});
```

> `messagebird`, `smsto`, `textlocal` and `bulksms` are scaffolds: they check credentials but do not send yet.

## Environment Variables

Each provider uses its own environment variables. Provide them in your runtime or a `.env` file (loaded by your app). Examples:

```env
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_FROM=+15005550006

MESSAGEBIRD_API_KEY=your_messagebird_key
MESSAGEBIRD_ORIGINATOR=MyBrand

SMSTO_API_KEY=your_smsto_key
SMSTO_SENDER_ID=MyBrand

TEXTLOCAL_API_KEY=your_textlocal_key
TEXTLOCAL_SENDER=MyBrand

BULKSMS_TOKEN_ID=your_bulksms_token_id
BULKSMS_TOKEN_SECRET=your_bulksms_token_secret

MIMSMS_USERNAME=you@example.com
MIMSMS_API_KEY=your_mimsms_key
MIMSMS_SENDER_NAME=MyBrand
MIMSMS_TRANSACTION_TYPE=T
MIMSMS_CAMPAIGN_ID=

SMSNETBD_API_KEY=your_smsnetbd_key
SMSNETBD_SENDER_ID=MyBrand
SMSNETBD_SCHEDULE=2021-10-13 16:00:52
SMSNETBD_CONTENT_ID=

BULKSMSBD_API_KEY=your_bulksmsbd_key
BULKSMSBD_SENDER_ID=MyBrand

AUTOMAS_API_KEY=your_automas_key
AUTOMAS_SENDER_ID=AUTOMAS
AUTOMAS_API_BASE_URL=https://api.automas.sms.com
```

## Results and Errors

`send` and `sendSms` never reject. They always resolve to a result:

```ts
const result = await sms.send({ to: ["+8801712345678"], message: "Hello" });

result.data;      // parsed provider body (success)
result.responses; // exact responses: status, statusText, headers, raw body

if (!result.success) {
  result.error; // e.g. "BulkSMSBD rejected the request (HTTP 200, code 1007): Balance Insufficient"
  result.errorDetail; // { code, message, retryable, statusCode, providerCode, providerMessage }
}
```

`responses` is meant for your server code. It can contain account details, so don't forward it to end users.

| `code` | Meaning |
| --- | --- |
| `INVALID_OPTIONS`, `INVALID_MESSAGE` | Bad input |
| `COUNTRY_NOT_ALLOWED` | A number is in a country you did not allow |
| `COUNTRY_UNKNOWN` | A number's country cannot be determined |
| `RECIPIENT_BLOCKED` | Your own guard refused it, or reasons differ |
| `MISSING_CONFIG` | A credential or setting is absent |
| `UNSUPPORTED_PROVIDER`, `NOT_IMPLEMENTED` | Unknown id, or a scaffolded adapter |
| `AUTH_FAILED` | Credentials or IP rejected |
| `INSUFFICIENT_BALANCE` | Top up the provider account |
| `RATE_LIMITED` | Slow down and retry |
| `PROVIDER_UNAVAILABLE` | Provider returned 5xx |
| `PROVIDER_REJECTED` | Provider refused the message |
| `NETWORK_ERROR`, `TIMEOUT`, `INVALID_RESPONSE` | Outcome unclear: it may have been sent |
| `PARTIAL_FAILURE` | Some Twilio recipients failed; see `data` |
| `UNKNOWN` | Unexpected exception, with its message |

`retryable` is `true` only for HTTP 429 and 503. Set `timeoutMs` to change the 30 second limit.

## Logging

Off by default.

```ts
createSmsClient({ adapter: twilio, logger: true });  // on
createSmsClient({ adapter: twilio, logger: false }); // off, even if SMS_KIT_LOG=true

createSmsClient({
  adapter: twilio,
  logger: { mode: "development", level: "debug", sink: (entry) => myLogger.write(entry) },
});
```

You can also set `SMS_KIT_LOG=true`. The mode comes from `logger.mode`, then `SMS_KIT_ENV`, then `NODE_ENV`, and defaults to production.

| | Development | Production |
| --- | --- | --- |
| Default level | `debug` | `warn` |
| Console format | readable | one JSON line |
| Provider body and error text | included | left out |

Recipient numbers are masked, and message text and request credentials are not logged. Response bodies logged in development can still contain personal data.

## Providers

Current provider ids:

- `twilio`
- `messagebird`
- `smsto`
- `textlocal`
- `bulksms`
- `mimsms`
- `smsnetbd`
- `bulksmsbd`
- `automas`

## Provider Examples

```typescript
import { sendSms } from "sms-kit";

// Twilio
await sendSms({
  provider: "twilio",
  message: {
    to: ["+15005550006"],
    message: "Twilio test message",
  },
  config: {
    accountSid: "your_twilio_sid",
    authToken: "your_twilio_token",
    from: "+15005550006",
  },
});
```

```typescript
import { sendSms } from "sms-kit";

// MessageBird
await sendSms({
  provider: "messagebird",
  message: {
    to: ["+8801712345678"],
    message: "MessageBird test message",
  },
  config: {
    accessKey: "your_messagebird_key",
    originator: "MyBrand",
  },
});
```

```typescript
import { sendSms } from "sms-kit";

// SMS.to
await sendSms({
  provider: "smsto",
  message: {
    to: ["+8801712345678"],
    message: "SMS.to test message",
  },
  config: {
    apiKey: "your_smsto_key",
    senderId: "MyBrand",
  },
});
```

```typescript
import { sendSms } from "sms-kit";

// Textlocal
await sendSms({
  provider: "textlocal",
  message: {
    to: ["+447000000000"],
    message: "Textlocal test message",
  },
  config: {
    apiKey: "your_textlocal_key",
    sender: "MyBrand",
  },
});
```

```typescript
import { sendSms } from "sms-kit";

// BulkSMS
await sendSms({
  provider: "bulksms",
  message: {
    to: ["+447000000000"],
    message: "BulkSMS test message",
  },
  config: {
    tokenId: "your_bulksms_token_id",
    tokenSecret: "your_bulksms_token_secret",
  },
});
```

```typescript
import { sendSms } from "sms-kit";

// MiMSMS
await sendSms({
  provider: "mimsms",
  message: {
    to: ["88018XXXXXXXX"],
    message: "MiMSMS test message",
    senderId: "MiM SMS",
  },
  config: {
    username: "you@example.com",
    apiKey: "your_mimsms_key",
    transactionType: "T",
    campaignId: null,
  },
});
```

```typescript
import { sendSms } from "sms-kit";

// sms.net.bd (Alpha SMS)
await sendSms({
  provider: "smsnetbd",
  message: {
    to: ["8801800000000", "8801700000000"],
    message: "sms.net.bd test message",
    senderId: "MyBrand",
  },
  config: {
    apiKey: "your_smsnetbd_key",
    schedule: "2021-10-13 16:00:52",
  },
});
```

```typescript
import { sendSms } from "sms-kit";

// BulkSMSBD
await sendSms({
  provider: "bulksmsbd",
  message: {
    to: ["88017XXXXXXXX"],
    message: "BulkSMSBD test message",
    senderId: "8809617626719",
  },
  config: {
    apiKey: "your_bulksmsbd_key",
  },
});
```

```typescript
import { sendSms } from "sms-kit";

// Automas
await sendSms({
  provider: "automas",
  message: {
    to: ["8801700000000", "8801800000000"],
    message: "Hello from Automas",
    senderId: "AUTOMAS",
  },
  config: {
    apiKey: "your_automas_key",
  },
});
```

## Releasing

```sh
bun run publish --patch   # or --minor, --major
bun run publish --current # release the version already in package.json
bun run publish --minor --dry-run
```

The script needs a clean, up-to-date `main`. It runs all checks, bumps the version, commits, tags and pushes. The tag starts [the publish workflow](.github/workflows/publish.yml), which publishes to npm and GitHub Packages and creates a GitHub release. If one registry fails, re-run the failed jobs.

Use `bun run publish`, not `bun publish`, which uploads from your machine.

### One-time setup

On npmjs.com, open the `sms-kit` package settings and add a trusted publisher:

| Field | Value |
| --- | --- |
| Publisher | GitHub Actions |
| Organization or user | `anisafifi` |
| Repository | `sms-kit` |
| Workflow filename | `publish.yml` |
| Environment | leave empty |
| Allowed actions | tick **npm publish** |

After the first successful release, delete the `NPM_TOKEN` secret and revoke that token on npm.

### Installing from GitHub Packages

The package is named `@anisafifi/sms-kit` there, and installing needs a GitHub token with `read:packages`, even for public packages. In `.npmrc`:

```ini
@anisafifi:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

Imports then use `@anisafifi/sms-kit`. Most users should install `sms-kit` from npm.

## License

This package is open-source and available under the MIT License.