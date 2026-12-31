// Lets the same number work with every provider when you switch.
export const clean = (value: string) => value.replace(/[\s\-().]/g, "").replace(/^00/, "+");

/** For Bangladeshi gateways: 8801XXXXXXXXX, no "+". */
export function toBdFormat(number: string): string {
  const digits = clean(number).replace(/^\+/, "");
  return /^01\d{9}$/.test(digits) ? `88${digits}` : digits;
}

/**
 * For Twilio: E.164. Only a full Bangladeshi number gets a "+" added, because
 * guessing the country of other numbers could message the wrong person.
 */
export function toE164(number: string): string {
  const value = clean(number);
  return /^8801\d{9}$/.test(value) ? `+${value}` : value;
}
