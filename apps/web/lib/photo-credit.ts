// Credit for a pin photo that an admin attached from the public gallery.
// The only profile field this may use is display_name. A missing, blank,
// or email-shaped name becomes "Member" so the line never falls back to a
// private field such as the account email.

const CREDIT_NAME_MAX = 80;

export const PIN_SOURCE_MEMBER_EMBED =
  'source_member:profiles!pins_source_member_id_fkey(display_name)';

export const PIN_SOURCE_EMBED =
  `source_submission_id, ${PIN_SOURCE_MEMBER_EMBED}`;

export function publicMemberName(displayName: unknown): string {
  if (typeof displayName !== 'string') return 'Member';
  const name = displayName.trim().replace(/\s+/g, ' ');
  if (!name || name.length > CREDIT_NAME_MAX) return 'Member';
  if (/[\u0000-\u001f\u007f]/.test(name)) return 'Member';
  if (name.includes('@') || name.includes('\\') || name.includes('<') || name.includes('>') || name.includes('://')) {
    return 'Member';
  }
  return name;
}

export function photoCreditLine(displayName: unknown): string {
  return `Photo by ${publicMemberName(displayName)}`;
}

export function embeddedDisplayName(profile: unknown): string | null {
  const row = Array.isArray(profile) ? profile[0] : profile;
  if (!row || typeof row !== 'object' || !('display_name' in row)) return null;
  const name = (row as { display_name?: unknown }).display_name;
  return typeof name === 'string' ? name : null;
}

const SOURCE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function pinPhotoCredit(pin: {
  source_submission_id?: string | null;
  source_member?: unknown;
} | null | undefined): string | null {
  const id = pin?.source_submission_id;
  if (typeof id !== 'string' || !SOURCE_ID.test(id)) return null;
  return photoCreditLine(embeddedDisplayName(pin?.source_member));
}
