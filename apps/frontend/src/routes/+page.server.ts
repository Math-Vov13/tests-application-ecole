import type { PageServerLoad } from './$types';
import { apiFetch } from '#lib/server/api.ts';
import type { Room } from '#lib/types.ts';

export const load: PageServerLoad = async ({ url }) => {
	const capacity = url.searchParams.get('capacity') ?? undefined;
	const equipment = url.searchParams.get('equipment') ?? undefined;

	const { rooms } = await apiFetch<{ rooms: Room[] }>('/api/rooms', {
		searchParams: { capacity, equipment }
	});

	return {
		rooms,
		filters: { capacity: capacity ?? '', equipment: equipment ?? '' }
	};
};
