import type { LayoutServerLoad } from './$types';
import { apiFetch, ApiError } from '#lib/server/api.ts';
import { clearSessionCookie } from '#lib/server/session.ts';
import type { User } from '#lib/types.ts';

export const load: LayoutServerLoad = async ({ locals, cookies }) => {
	if (!locals.token) return { user: null as User | null };

	try {
		const { user } = await apiFetch<{ user: User }>('/api/auth/me', { token: locals.token });
		return { user };
	} catch (error) {
		if (error instanceof ApiError && error.status === 401) {
			clearSessionCookie(cookies);
		}
		return { user: null as User | null };
	}
};
