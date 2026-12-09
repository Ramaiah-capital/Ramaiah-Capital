import * as Icons from 'lucide-react';

const ICON_KEYS = Object.keys(Icons).filter((key) => {
  if (!/^[A-Z]/.test(key)) return false;
  const val = Icons[key];
  return typeof val === 'function' || (typeof val === 'object' && val !== null && Boolean(val.$$typeof));
});

const LOWER_ICON_MAP = new Map(ICON_KEYS.map((key) => [key.toLowerCase(), key]));

/**
 * Safely resolve a Lucide icon name to a React component.
 * Supports exact match and case-insensitive match, and always falls back to
 * `fallback` so a mistyped icon name in Admin never crashes the public site.
 */
export function resolveLucideIcon(name, fallback = Icons.Star) {
  const trimmed = String(name || '').trim();
  if (!trimmed) return fallback;

  if (Object.prototype.hasOwnProperty.call(Icons, trimmed)) {
    const candidate = Icons[trimmed];
    if (
      typeof candidate === 'function' ||
      (typeof candidate === 'object' && candidate !== null && Boolean(candidate.$$typeof))
    ) {
      return candidate;
    }
  }

  const matchedKey = LOWER_ICON_MAP.get(trimmed.toLowerCase());
  if (matchedKey) {
    return Icons[matchedKey] || fallback;
  }

  return fallback;
}

export function isValidLucideIcon(name) {
  const trimmed = String(name || '').trim();
  if (!trimmed) return false;
  return LOWER_ICON_MAP.has(trimmed.toLowerCase());
}
