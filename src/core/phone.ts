// Lets the same number work with every provider when you switch.
export const clean = (value: string) => value.replace(/[\s\-().]/g, "").replace(/^00/, "+");

/**
 * Only for adapters of Bangladeshi gateways, which expect 8801XXXXXXXXX and
 * serve local 01XXXXXXXXX numbers. Not a general rule of this package.
 */
export function toBdFormat(number: string): string {
  const digits = clean(number).replace(/^\+/, "");
  return /^01\d{9}$/.test(digits) ? `88${digits}` : digits;
}
