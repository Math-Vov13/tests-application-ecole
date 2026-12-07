import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { apiFetch, ApiError } from '#lib/server/api.ts';
import type { Booking } from '#lib/types.ts';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.token) redirect(303, '/login');

	const { bookings } = await apiFetch<{ bookings: Booking[] }>('/api/bookings', {
		token: locals.token
	});

	return { bookings };
};

export const actions: Actions = {
	cancel: async ({ request, locals }) => {
		if (!locals.token) redirect(303, '/login');

		const form = await request.formData();
		const id = String(form.get('id') ?? '');

		try {
			await apiFetch(`/api/bookings/${id}`, { method: 'DELETE', token: locals.token });
		} catch (err) {
			if (err instanceof ApiError) return fail(err.status, { error: err.message });
			return fail(500, { error: "Erreur inattendue lors de l'annulation." });
		}

		return { success: true };
	}
};
