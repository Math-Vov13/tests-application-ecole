import { fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import { apiFetch, ApiError } from '#lib/server/api.ts';
import { setSessionCookie } from '#lib/server/session.ts';
import type { User } from '#lib/types.ts';

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const form = await request.formData();
		const username = String(form.get('username') ?? '').trim();
		const email = String(form.get('email') ?? '').trim();
		const password = String(form.get('password') ?? '');

		try {
			const data = await apiFetch<{ token: string; user: User }>('/api/auth/register', {
				method: 'POST',
				body: { username, email, password }
			});
			setSessionCookie(cookies, data.token);
		} catch (error) {
			if (error instanceof ApiError) {
				return fail(error.status, { error: error.message, username, email });
			}
			return fail(500, { error: 'Erreur inattendue, réessayez.', username, email });
		}

		redirect(303, '/');
	}
};
