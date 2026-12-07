import type { Cookies } from '@sveltejs/kit';
import { dev } from '$app/env';

const COOKIE_NAME = 'session';
const MAX_AGE_SECONDS = 60 * 60 * 24; // garde la parité avec JWT_EXPIRES_IN_SECONDS côté backend

export function setSessionCookie(cookies: Cookies, token: string) {
	cookies.set(COOKIE_NAME, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: !dev,
		maxAge: MAX_AGE_SECONDS
	});
}

export function clearSessionCookie(cookies: Cookies) {
	cookies.delete(COOKIE_NAME, { path: '/' });
}
