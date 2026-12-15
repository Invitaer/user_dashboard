import { type HostLocation, sameHostUrl } from './apiUrl';

const INVITATION_PORT = 8095;

/** NEXT_PUBLIC_INVITATION_URL, else the templates app port on the current host. */
function invitationBaseUrl(location?: HostLocation): string {
  return process.env.NEXT_PUBLIC_INVITATION_URL || sameHostUrl(INVITATION_PORT, location);
}

/**
 * Builds a guest's personalized public invitation URL:
 *   {base}/{slug}?uuid_guess={guestId}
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
export function buildPreviewUrl(slug: string, location?: HostLocation): string {
  const params = new URLSearchParams({ preview_guest: PREVIEW_GUEST_NAME });
  return `${invitationBaseUrl(location)}/${slug}?${params}`;
}

/**
 * Message the preview iframe listens to in order to scroll to a section.
 * Must match `templates/src/core/SectionRenderer.jsx`.
 */
export const SHOW_SECTION_MESSAGE = 'invitae:show-section';

/**
 * Live preview: the iframe announces `ready` once it listens, and renders the
 * last `draft` it received instead of the saved invitation. Must match
 * `templates/src/core/usePreviewDraft.js`.
 */
export const PREVIEW_READY_MESSAGE = 'invitae:preview-ready';
export const PREVIEW_DRAFT_MESSAGE = 'invitae:preview-draft';

/**
 * DOM id of the `occurrence`-th section of `type` (0-based, counted over every
 * section in order, hidden ones included). Must match the templates renderer.
 */
export function previewSectionAnchor(type: string, occurrence: number): string {
  return `section-${type}-${occurrence}`;
}
