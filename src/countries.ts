// Separate entry point, so the phone metadata is only bundled when imported.
import {
  isSupportedCountry,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js/max";
import { clean, toBdFormat } from "./core/phone";
import type { RecipientGuard, SmsProviderId } from "./types";

export type { CountryCode } from "libphonenumber-js/max";

/**
 * Returns the ISO 3166-1 alpha-2 country of a number, or `undefined` when it
 * cannot be determined reliably.
 *
 * Numbers need `+` or `00` and a country code. The exception is a Bangladeshi
 * number (`8801XXXXXXXXX`, or `01XXXXXXXXX` except with Twilio).
 *
 * @param number - Phone number; spaces, dashes, dots and brackets are ignored.
 * @param provider - Pass `"twilio"` to stop `01…` being read as Bangladeshi.
 *
 * @example
 * ```ts
 * import { getRecipientCountry } from "sms-kit/countries";
 *
 * getRecipientCountry("+14165550123"); // "CA"
 * getRecipientCountry("01712345678"); // "BD"
 * getRecipientCountry("4155550123"); // undefined: no country code
 * ```
 */
export function getRecipientCountry(
  number: string,
  provider?: SmsProviderId
): CountryCode | undefined {
  let value = clean(number);
  // Digits only: otherwise "+880…,+44…" would pass as its first number.
  if (!/^\+?\d{7,15}$/.test(value)) return undefined;

  if (!value.startsWith("+")) {
    // Match what the Bangladeshi gateways actually send.
    const full = provider === "twilio" ? value : toBdFormat(value);
    if (!/^8801\d{9}$/.test(full)) return undefined;
    value = `+${full}`;
  }

  const parsed = parsePhoneNumberFromString(value);
  return parsed?.isValid() ? parsed.country : undefined;
}

// "Jamaica (JM)", or just the code where Intl.DisplayNames is unavailable.
function countryName(code: string): string {
  try {
    const name = new Intl.DisplayNames(["en"], { type: "region" }).of(code);
    return name && name !== code ? `${name} (${code})` : code;
  } catch {
    return code;
  }
}

/**
 * Allows sending only to the listed countries, to avoid unexpected SMS charges.
 * If any recipient is outside them, or its country is unknown, nothing is sent
 * and the result says which number was refused and why, with the code
 * `COUNTRY_NOT_ALLOWED` or `COUNTRY_UNKNOWN`.
 *
 * Needs the optional dependency: `bun add libphonenumber-js`.
 *
 * @param countries - ISO codes as an array, or a comma-separated string such as
 * an env value.
 * @throws If the list is empty or has an unknown code, so that a typo or a
 * missing env value cannot silently allow everything.
 *
 * @example
 * ```ts
 * import { createSms } from "sms-kit";
 * import { allowCountries } from "sms-kit/countries";
 *
 * const sms = createSms({ env, recipientGuard: allowCountries(["BD"]) });
 * const result = await sms.send({ to: ["+447400123456"], message: "Hi" });
 * result.errorDetail?.code; // "COUNTRY_NOT_ALLOWED"
 * result.error;
 * // "Message not sent. ****3456: United Kingdom (GB) is not an allowed
 * //  country. Allowed: Bangladesh (BD)."
 * ```
 *
 * @example
 * From env, e.g. `SMS_ALLOWED_COUNTRIES=BD,IN`:
 * ```ts
 * import { allowCountries } from "sms-kit/countries";
 *
 * const guard = allowCountries(env.SMS_ALLOWED_COUNTRIES);
 * ```
 */
export function allowCountries(
  countries: readonly CountryCode[] | string | undefined
): RecipientGuard {
  const list = (typeof countries === "string" ? countries.split(",") : countries ?? [])
    .map((code) => code.trim().toUpperCase())
    .filter(Boolean);
  if (list.length === 0) {
    throw new Error("allowCountries needs at least one country code, e.g. [\"BD\"].");
  }
  const unknown = list.filter((code) => !isSupportedCountry(code));
  if (unknown.length > 0) {
    throw new Error(`allowCountries got unknown country codes: ${unknown.join(", ")}.`);
  }
  const allowed = new Set(list);
  const names = list.slice(0, 5).map(countryName).join(", ");
  const summary = list.length > 5 ? `${names} and ${list.length - 5} more` : names;

  return (number, provider) => {
    const country = getRecipientCountry(number, provider);
    if (!country) {
      return {
        code: "COUNTRY_UNKNOWN",
        reason:
          "cannot tell which country this number is in. Write it with + and the country code, e.g. +8801712345678.",
      };
    }
    if (allowed.has(country)) return undefined;
    return {
      code: "COUNTRY_NOT_ALLOWED",
      country,
      reason: `${countryName(country)} is not an allowed country. Allowed: ${summary}.`,
    };
  };
}
