import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { apiFetch, ApiError } from '#lib/server/api.ts';
import type { Room } from '#lib/types.ts';

export const load: PageServerLoad = async ({ params, locals }) => {
	try {
		const { room } = await apiFetch<{ room: Room }>(`/api/rooms/${params.id}`);
		return { room, isAuthenticated: Boolean(locals.token) };
	} catch (err) {
		if (err instanceof ApiError && err.status === 404) {
			error(404, 'Chambre introuvable');
		}
		throw err;
	}
};

export const actions: Actions = {
	default: async ({ request, params, locals }) => {
		if (!locals.token) {
			return fail(401, {
				error: 'Connectez-vous pour réserver une chambre.',
				startTimeLocal: '',
				endTimeLocal: ''
			});
		}

		const form = await request.formData();
		const startTimeLocal = String(form.get('startTime') ?? '');
		const endTimeLocal = String(form.get('endTime') ?? '');

		if (!startTimeLocal || !endTimeLocal) {
			return fail(400, { error: 'Veuillez choisir un créneau complet.', startTimeLocal, endTimeLocal });
		}

		const startTime = new Date(startTimeLocal).toISOString();
		const endTime = new Date(endTimeLocal).toISOString();

		try {
			await apiFetch('/api/bookings', {
				method: 'POST',
				token: locals.token,
				body: { roomId: Number(params.id), startTime, endTime }
			});
		} catch (err) {
			if (err instanceof ApiError) {
				return fail(err.status, { error: err.message, startTimeLocal, endTimeLocal });
			}
			return fail(500, { error: 'Erreur inattendue, réessayez.', startTimeLocal, endTimeLocal });
		}

		redirect(303, '/bookings');
	}
};
