import type { PageServerLoad } from './$types';
import { apiFetch } from '#lib/server/api.ts';
import type { Room } from '#lib/types.ts';

export const load: PageServerLoad = async ({ url }) => {
	// The filter form submits both fields via GET even when only one was
	// touched, so an untouched field arrives as an empty string rather than
	// absent — normalize that to undefined before it reaches the API's
	// stricter (non-empty) validation.
	const capacity = url.searchParams.get('capacity')?.trim() || undefined;
	const equipment = url.searchParams.get('equipment')?.trim() || undefined;

	const { rooms } = await apiFetch<{ rooms: Room[] }>('/api/rooms', {
		searchParams: { capacity, equipment }
	});

	return {
		rooms,
		filters: { capacity: capacity ?? '', equipment: equipment ?? '' }
	};
};
