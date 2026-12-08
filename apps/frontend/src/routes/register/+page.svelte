<script lang="ts">
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();

	// Plain page reloads on submit, so these only need to seed once per load —
	// bind:value (rather than a reactive value={...}) keeps typing from being
	// fought by re-renders.
	let username = $state(form?.username ?? '');
	let email = $state(form?.email ?? '');
</script>

<svelte:head>
	<title>Inscription — EasyBooking</title>
</svelte:head>

<div class="mx-auto max-w-sm">
	<h1 class="mb-6 text-xl font-semibold text-app-text">Créer un compte</h1>

	<form method="POST" class="flex flex-col gap-4">
		{#if form?.error}
			<p class="rounded-md bg-app-danger/10 px-3 py-2 text-sm text-app-danger">
				{form.error}
			</p>
		{/if}

		<label class="flex flex-col gap-1 text-sm text-app-text">
			Nom d'utilisateur
			<input
				type="text"
				name="username"
				required
				minlength="3"
				bind:value={username}
				class="rounded-md border border-app-border bg-app-surface px-3 py-2 text-app-text outline-none focus:border-app-accent"
			/>
		</label>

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
				minlength="8"
				class="rounded-md border border-app-border bg-app-surface px-3 py-2 text-app-text outline-none focus:border-app-accent"
			/>
		</label>

		<button
			type="submit"
			class="mt-2 rounded-md bg-app-primary px-4 py-2 text-sm font-medium text-app-primary-fg hover:opacity-90"
		>
			S'inscrire
		</button>
	</form>

	<p class="mt-4 text-sm text-app-text-muted">
		Déjà un compte ? <a href="/login" class="text-app-accent hover:underline">Se connecter</a>
	</p>
</div>
