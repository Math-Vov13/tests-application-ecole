<script lang="ts">
	import type { ActionData, PageProps } from './$types';

	let { data, form }: PageProps & { form: ActionData } = $props();

	function formatSlot(startTime: string, endTime: string) {
		const start = new Date(startTime);
		const end = new Date(endTime);
		const date = start.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
		const startHour = start.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
		const endHour = end.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
		return `${date} · ${startHour} – ${endHour}`;
	}
</script>

<svelte:head>
	<title>Mes réservations — EasyBooking</title>
</svelte:head>

<h1 class="mb-6 text-xl font-semibold text-app-text">Mes réservations</h1>

{#if form?.error}
	<p class="mb-4 rounded-md bg-app-danger/10 px-3 py-2 text-sm text-app-danger">{form.error}</p>
{/if}

{#if data.bookings.length === 0}
	<p class="text-app-text-muted">
		Vous n'avez aucune réservation. <a href="/" class="text-app-accent hover:underline"
			>Voir les chambres disponibles</a
		>.
	</p>
{:else}
	<ul class="flex flex-col gap-3">
		{#each data.bookings as booking (booking.id)}
			<li
				class="flex items-center justify-between rounded-lg border border-app-border bg-app-surface p-4"
			>
				<div>
					<p class="font-medium text-app-text">{booking.roomName}</p>
					<p class="text-sm text-app-text-muted">
						{formatSlot(booking.startTime, booking.endTime)}
					</p>
					<p class="mt-1 text-xs text-app-text-muted">
						Statut :
						<span class={booking.status === 'cancelled' ? 'text-app-danger' : 'text-app-success'}>
							{booking.status === 'cancelled' ? 'annulée' : 'confirmée'}
						</span>
					</p>
				</div>

				{#if booking.status === 'confirmed' && new Date(booking.startTime) > new Date()}
					<form method="POST" action="?/cancel">
						<input type="hidden" name="id" value={booking.id} />
						<button
							type="submit"
							class="rounded-md border border-app-danger px-3 py-1.5 text-sm text-app-danger hover:bg-app-danger/10"
						>
							Annuler
						</button>
					</form>
				{/if}
			</li>
		{/each}
	</ul>
{/if}
