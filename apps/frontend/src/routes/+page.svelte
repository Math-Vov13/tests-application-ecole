<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// The filter form is a GET submission, which SvelteKit handles as a
	// client-side navigation (no full reload) — this component instance
	// persists across it. A plain value={data.filters.x} fights typing by
	// re-asserting itself on every reactive tick, so instead we mirror the
	// loaded filters into local state and only resync it when the loaded
	// data itself actually changes (i.e. after a real navigation).
	let capacity = $state(data.filters.capacity);
	let equipment = $state(data.filters.equipment);

	$effect(() => {
		capacity = data.filters.capacity;
	});
	$effect(() => {
		equipment = data.filters.equipment;
	});
</script>

<svelte:head>
	<title>Chambres — EasyBooking</title>
</svelte:head>

<h1 class="mb-6 text-xl font-semibold text-app-text">Chambres disponibles</h1>

<form method="GET" class="mb-6 flex flex-wrap items-end gap-3">
	<label class="flex flex-col gap-1 text-sm text-app-text">
		Capacité minimale
		<input
			type="number"
			name="capacity"
			min="1"
			bind:value={capacity}
			class="w-32 rounded-md border border-app-border bg-app-surface px-3 py-2 text-app-text outline-none focus:border-app-accent"
		/>
	</label>

	<label class="flex flex-col gap-1 text-sm text-app-text">
		Équipement
		<input
			type="text"
			name="equipment"
			placeholder="ex: wifi"
			bind:value={equipment}
			class="w-48 rounded-md border border-app-border bg-app-surface px-3 py-2 text-app-text outline-none focus:border-app-accent"
		/>
	</label>

	<button
		type="submit"
		class="rounded-md border border-app-border px-4 py-2 text-sm text-app-text hover:bg-app-bg"
	>
		Filtrer
	</button>

	{#if data.filters.capacity || data.filters.equipment}
		<a href="/" class="text-sm text-app-text-muted hover:text-app-text">Réinitialiser</a>
	{/if}
</form>

{#if data.rooms.length === 0}
	<p class="text-app-text-muted">Aucune chambre ne correspond à ces critères.</p>
{:else}
	<ul class="grid gap-4 sm:grid-cols-2">
		{#each data.rooms as room (room.id)}
			<li class="rounded-lg border border-app-border bg-app-surface p-4">
				<h2 class="font-medium text-app-text">{room.name}</h2>
				<p class="mt-1 text-sm text-app-text-muted">Capacité : {room.capacity} personnes</p>

				{#if room.equipment.length > 0}
					<ul class="mt-2 flex flex-wrap gap-1.5">
						{#each room.equipment as item}
							<li class="rounded-full bg-app-bg px-2 py-0.5 text-xs text-app-text-muted">
								{item}
							</li>
						{/each}
					</ul>
				{/if}

				<a
					href={`/rooms/${room.id}`}
					class="mt-3 inline-block rounded-md bg-app-primary px-3 py-1.5 text-sm text-app-primary-fg hover:opacity-90"
				>
					Réserver
				</a>
			</li>
		{/each}
	</ul>
{/if}
