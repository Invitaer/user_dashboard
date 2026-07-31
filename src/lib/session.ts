/**
 * Name of the session cookie this app owns.
 *
 * It must differ from the admin dashboard's, and that is not a stylistic
 * choice: cookies are identified by name + domain + path, and the PORT is not
 * part of that. In development both dashboards answer on `localhost`, so a
 * shared name made them literally the same cookie — signing into one replaced
 * the session of the other.
 *
 * Kept in step with `AUTH_COOKIE_NAMES.user` in the API.
 */
export const SESSION_COOKIE = 'invitae_user_session';
