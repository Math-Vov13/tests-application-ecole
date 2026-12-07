import { fail, redirect } from '@sveltejs/kit';
import type { Actions } from './$types';
import { apiFetch, ApiError } from '#lib/server/api.ts';
import { setSessionCookie } from '#lib/server/session.ts';
import type { User } from '#lib/types.ts';

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const form = await request.formData();
		const email = String(form.get('email') ?? '').trim();
		const password = String(form.get('password') ?? '');

		try {
			const data = await apiFetch<{ token: string; user: User }>('/api/auth/login', {
				method: 'POST',
				body: { email, password }
			});
			setSessionCookie(cookies, data.token);
		} catch (error) {
			if (error instanceof ApiError) {
				return fail(error.status, { error: error.message, email });
			}
			return fail(500, { error: 'Erreur inattendue, réessayez.', email });
		}

		redirect(303, '/');
	}
};
