<script>
	import { dev } from '$app/environment';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import { resetDatabase } from '$lib/db/client.js';
	// `resetDatabase` is the one dev-only escape hatch that bypasses `$lib/api/`
	// because it tears down the entire PGlite state — including the cached
	// drizzle handle — and re-initializes the schema. It is not wrapped in a
	// `dbResponse` envelope because the caller must re-mount everything.
	import { publishStorageReset } from '$lib/reset-sync.js';
	import { removeAllAssets } from '$lib/services/assets.js';
	import { onMount } from 'svelte';

	const DATABASE_URL = 'idb://db-provenance-tool';
	const OPFS_ROOT = '/db-provenance-tool/projects';

	let status = $state('idle');
	let message = $state('Preparing reset...');

	async function resetDevStorage() {
		if (!dev) {
			status = 'error';
			message = 'This reset page is available only in development.';
			return;
		}

		status = 'running';
		message = 'Resetting PGlite tables and deleting OPFS assets for the dev app...';

		try {
			await resetDatabase();
			await removeAllAssets();
			publishStorageReset();
			status = 'success';
			message =
				'Dev storage reset completed. Other open app tabs will be redirected to the projects list automatically.';
		} catch (error) {
			status = 'error';
			message = error instanceof Error ? error.message : String(error);
		}
	}

	onMount(() => {
		resetDevStorage();
	});
</script>

<svelte:head>
	<title>Reset Dev Storage</title>
</svelte:head>

<section class="min-vh-100 d-flex align-items-center justify-content-center py-5">
	<div class="card shadow-sm border-secondary-subtle" style="max-width: 42rem; width: 100%;">
		<div class="card-body p-4 p-md-5 d-flex flex-column gap-4">
			<div class="d-flex flex-column gap-2">
				<p class="mb-0 text-uppercase small fw-semibold text-body-secondary">Development Utility</p>
				<h1 class="mb-0 fs-2 fw-bold">Reset local DB and assets</h1>
				<p class="mb-0 text-body-secondary">
					This page deletes the browser-local IndexedDB database and the OPFS asset root used by the
					dev app.
				</p>
			</div>

			<div
				class={`alert mb-0 ${status === 'success' ? 'alert-success' : status === 'error' ? 'alert-danger' : 'alert-secondary'}`}
			>
				{message}
			</div>

			<div class="d-flex flex-wrap gap-2">
				<BaseButton
					class="btn btn-primary"
					icon="arrow-clockwise"
					text={status === 'running' ? 'Resetting...' : 'Run reset again'}
					onClick={resetDevStorage}
					disabled={status === 'running'}
				/>
				<BaseButton
					class="btn btn-outline-secondary"
					icon="folder"
					text="Back to projects"
					onClick={() => goto(resolve('/projects'))}
				/>
			</div>

			<div class="small text-body-secondary d-flex flex-column gap-1">
				<div><strong>PGlite URL:</strong> {DATABASE_URL}</div>
				<div><strong>OPFS root:</strong> {OPFS_ROOT}</div>
			</div>
		</div>
	</div>
</section>
