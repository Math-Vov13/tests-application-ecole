<script lang="ts">
	import '#lib/assets/layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="flex min-h-screen flex-col">
	<header class="border-b border-app-border bg-app-surface">
		<nav class="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
			<a href="/" class="text-lg font-semibold text-app-text">EasyBooking</a>

			<div class="flex items-center gap-4 text-sm">
				<a href="/" class="text-app-text-muted hover:text-app-text">Chambres</a>

				{#if data.user}
					<a href="/bookings" class="text-app-text-muted hover:text-app-text">
						Mes réservations
					</a>
					<span class="text-app-text-muted">{data.user.username}</span>
					<form method="POST" action="/logout">
						<button
							type="submit"
							class="rounded-md border border-app-border px-3 py-1.5 text-app-text hover:bg-app-bg"
						>
							Déconnexion
						</button>
					</form>
				{:else}
					<a href="/login" class="text-app-text-muted hover:text-app-text">Connexion</a>
					<a
						href="/register"
						class="rounded-md bg-app-primary px-3 py-1.5 text-app-primary-fg hover:opacity-90"
					>
						Inscription
					</a>
				{/if}
			</div>
		</nav>
	</header>

	<main class="mx-auto w-full max-w-3xl flex-1 px-6 py-8">
		{@render children()}
	</main>
</div>
