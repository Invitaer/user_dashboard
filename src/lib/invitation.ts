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

/** Shown in the editor preview so the member sees how a guest name reads. */
export const PREVIEW_GUEST_NAME = 'Fam. Lopez Garza';

/**
 * The public page of the slug for a sample guest — what the editor previews.
 * `preview_guest` carries only a display name, no guest id, so the preview
 * can never confirm attendance on behalf of a real guest.
 */
export function buildPreviewUrl(slug: string): string {
  const params = new URLSearchParams({ preview_guest: PREVIEW_GUEST_NAME });
  return `${invitationBaseUrl()}/${slug}?${params}`;
}
