const DEFAULT_INVITATION_BASE_URL = 'http://localhost:8095';

function invitationBaseUrl(): string {
  return process.env.NEXT_PUBLIC_INVITATION_URL ?? DEFAULT_INVITATION_BASE_URL;
}

/**
 * Builds a guest's personalized public invitation URL:
 *   {base}/{slug}?uuid_guess={guestId}
 * Base comes from NEXT_PUBLIC_INVITATION_URL (the templates app, port 8095).
 */
export function buildInvitationUrl(slug: string, guestId: string): string {
  return `${invitationBaseUrl()}/${slug}?uuid_guess=${guestId}`;
}

/** The public page of the slug without a guest — what the editor previews. */
export function buildPreviewUrl(slug: string): string {
  return `${invitationBaseUrl()}/${slug}`;
}
