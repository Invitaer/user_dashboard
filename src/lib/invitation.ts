const DEFAULT_INVITATION_BASE_URL = 'http://localhost:3030';

/**
 * Builds a guest's personalized public invitation URL:
 *   {base}/{slug}?guest={guestId}
 * Base comes from NEXT_PUBLIC_INVITATION_URL (the templates app, port 3030).
 */
export function buildInvitationUrl(slug: string, guestId: string): string {
  const base =
    process.env.NEXT_PUBLIC_INVITATION_URL ?? DEFAULT_INVITATION_BASE_URL;
  return `${base}/${slug}?guest=${guestId}`;
}
