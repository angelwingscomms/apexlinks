import { USERNAME_MAX } from './limits';

const USERNAME = new RegExp(`^[a-z0-9_]{1,${USERNAME_MAX}}$`);
export const has_username = (username: string | undefined): boolean =>
	!!username && USERNAME.test(username);

/**
 * A profile url from whichever half the caller happens to hold. `get_user_names` falls back
 * to the raw uid when it cannot find someone, so anything that is not a legal username goes
 * the /user route, which looks the handle up and redirects.
 */
export const profile_url = (
	username: string | undefined,
	uid: string
): `/@${string}` | `/user/${string}` =>
	username && USERNAME.test(username) ? `/@${username}` : `/user/${uid}`;

export const chat_url = (
	username: string | undefined,
	uid: string
): `/@chat/${string}` | `/chat/${string}` =>
	username && USERNAME.test(username) ? `/@chat/${username}` : `/chat/${uid}`;

export type Kind = 'p' | 's';
export const noun = (k: Kind) => (k === 'p' ? 'product' : 'service');
export const listing_path = (l: { k: Kind; i: string }) => `/${noun(l.k)}s/${l.i}`;
