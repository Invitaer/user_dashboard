const API_PORT = 3000;

export type HostLocation = Pick<Location, 'protocol' | 'hostname'>;

function browserLocation(): HostLocation | undefined {
  return typeof window === 'undefined' ? undefined : window.location;
}

/**
 * `port` on the host the dashboard was opened from, so opening it by LAN IP
 * reaches the sibling services on that same IP: `localhost` would point at the
 * visitor's own device. Falls back to localhost where there is no window (SSR).
 */
export function sameHostUrl(port: number, location: HostLocation | undefined = browserLocation()): string {
  if (!location) return `http://localhost:${port}`;
  return `${location.protocol}//${location.hostname}:${port}`;
}

/**
 * Base URL of the Invitae API: NEXT_PUBLIC_API_URL, else the API port on the
 * current host — a different host would also break the session cookie.
 */
export function apiBaseUrl(location: HostLocation | undefined = browserLocation()): string {
  return process.env.NEXT_PUBLIC_API_URL || sameHostUrl(API_PORT, location);
}
