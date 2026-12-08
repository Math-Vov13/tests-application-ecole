<script lang="ts">
	import type { ActionData, PageProps } from './$types';

	let { data, form }: PageProps & { form: ActionData } = $props();
</script>

<svelte:head>
	<title>{data.room.name} — EasyBooking</title>
</svelte:head>

<a href="/" class="text-sm text-app-text-muted hover:text-app-text">&larr; Toutes les chambres</a>

<h1 class="mt-3 text-xl font-semibold text-app-text">{data.room.name}</h1>
<p class="mt-1 text-sm text-app-text-muted">Capacité : {data.room.capacity} personnes</p>

{#if data.room.equipment.length > 0}
	<ul class="mt-2 flex flex-wrap gap-1.5">
		{#each data.room.equipment as item}
			<li class="rounded-full bg-app-bg px-2 py-0.5 text-xs text-app-text-muted">{item}</li>
		{/each}
	</ul>
{/if}

<div class="mt-8 max-w-sm rounded-lg border border-app-border bg-app-surface p-5">
	<h2 class="mb-4 font-medium text-app-text">Réserver ce créneau</h2>

	{#if !data.isAuthenticated}
		<p class="text-sm text-app-text-muted">
			<a href="/login" class="text-app-accent hover:underline">Connectez-vous</a> pour réserver
			cette chambre.
		</p>
	{:else}
		<form method="POST" class="flex flex-col gap-4">
			{#if form?.error}
				<p class="rounded-md bg-app-danger/10 px-3 py-2 text-sm text-app-danger">
					{form.error}
				</p>
			{/if}

			<label class="flex flex-col gap-1 text-sm text-app-text">
				Début
				<input
					type="datetime-local"
					name="startTime"
					required
					value={form?.startTimeLocal ?? ''}
					class="rounded-md border border-app-border bg-app-surface px-3 py-2 text-app-text outline-none focus:border-app-accent"
				/>
			</label>

			<label class="flex flex-col gap-1 text-sm text-app-text">
				Fin
				<input
					type="datetime-local"
					name="endTime"
					required
					value={form?.endTimeLocal ?? ''}
					class="rounded-md border border-app-border bg-app-surface px-3 py-2 text-app-text outline-none focus:border-app-accent"
				/>
			</label>

			<button
				type="submit"
				class="mt-2 rounded-md bg-app-primary px-4 py-2 text-sm font-medium text-app-primary-fg hover:opacity-90"
			>
				Confirmer la réservation
			</button>
		</form>
	{/if}
</div>
