export const FACTUAL_NORMALIZATION_VERSION = "r7-factual-normalization-v1";
export function normalizeFactualAnswer(input: string, caseSensitive = false): string | null {
  if (typeof input !== "string" || input.length > 4096 || /[\p{Cf}\p{Cs}\p{Co}\p{Cn}\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u.test(input)) return null;
  let value = input.normalize("NFC").replace(/\r\n?/g, "\n").replace(/[\p{Zs}\t]+/gu, " ").trim();
  value = value.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
  const wrapper = /^(\*\*|__|\x60)([^\n]+)\1$/.exec(value);
  if (wrapper) value = wrapper[2].trim();
  if (/[\p{L}\p{N}]\.$/u.test(value)) value = value.slice(0, -1);
  if (!value || /[\p{Cf}\p{Cc}]/u.test(value.replace(/\n/g, ""))) return null;
  return caseSensitive ? value : value.toLowerCase().normalize("NFC");
}
