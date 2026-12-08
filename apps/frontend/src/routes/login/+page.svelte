<script lang="ts">
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();

	// Plain page reloads on submit, so this only needs to seed once per load —
	// bind:value (rather than a reactive value={...}) keeps typing from being
	// fought by re-renders.
	let email = $state(form?.email ?? '');
</script>

<svelte:head>
	<title>Connexion — EasyBooking</title>
</svelte:head>

<div class="mx-auto max-w-sm">
	<h1 class="mb-6 text-xl font-semibold text-app-text">Se connecter</h1>

	<form method="POST" class="flex flex-col gap-4">
		{#if form?.error}
			<p class="rounded-md bg-app-danger/10 px-3 py-2 text-sm text-app-danger">
				{form.error}
			</p>
		{/if}

		<label class="flex flex-col gap-1 text-sm text-app-text">
			E-mail
			<input
				type="email"
				name="email"
				required
				bind:value={email}
				class="rounded-md border border-app-border bg-app-surface px-3 py-2 text-app-text outline-none focus:border-app-accent"
			/>
		</label>

		<label class="flex flex-col gap-1 text-sm text-app-text">
			Mot de passe
			<input
				type="password"
				name="password"
				required
				class="rounded-md border border-app-border bg-app-surface px-3 py-2 text-app-text outline-none focus:border-app-accent"
			/>
		</label>

		<button
			type="submit"
			class="mt-2 rounded-md bg-app-primary px-4 py-2 text-sm font-medium text-app-primary-fg hover:opacity-90"
		>
			Se connecter
		</button>
	</form>

	<p class="mt-4 text-sm text-app-text-muted">
		Pas encore de compte ? <a href="/register" class="text-app-accent hover:underline">S'inscrire</a>
	</p>
</div>
