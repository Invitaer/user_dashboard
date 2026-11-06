const API_PORT = 3000;

type HostLocation = Pick<Location, 'protocol' | 'hostname'>;

/**
 * Base URL of the Invitae API. Without NEXT_PUBLIC_API_URL it targets the API
 * port on the host the dashboard was opened from, so opening it by LAN IP
 * calls the API on that same IP: `localhost` would point at the visitor's own
 * device, and a different host would also break the session cookie.
 */
export function apiBaseUrl(
  location: HostLocation | undefined = typeof window === 'undefined' ? undefined : window.location,
): string {
  const configured = process.env.NEXT_PUBLIC_API_URL;
  if (configured) return configured;
  if (!location) return `http://localhost:${API_PORT}`;
  return `${location.protocol}//${location.hostname}:${API_PORT}`;
}
