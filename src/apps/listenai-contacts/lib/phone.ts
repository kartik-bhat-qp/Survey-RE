/**
 * §9.7 — normalise phone values toward E.164.
 * Accepts dialled national numbers with an optional default country calling code.
 */
export function normalizeToE164(
  raw: string | null | undefined,
  defaultCountryCode = '1',
): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const digits = trimmed.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) {
    const rest = digits.slice(1).replace(/\D/g, '');
    return rest ? `+${rest}` : '';
  }

  const national = digits.replace(/\D/g, '');
  if (!national) return '';
  return `+${defaultCountryCode}${national}`;
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}
