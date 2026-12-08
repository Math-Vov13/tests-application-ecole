import type { Handle } from '@sveltejs/kit/hooks';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.token = event.cookies.get('session') ?? null;
	return resolve(event);
};
