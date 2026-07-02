<script>
	import { invalidateAll } from '$app/navigation';

	import BaseButton from '$lib/components/base/BaseButton.svelte';
	import EntityPageHeader from '$lib/components/shared/EntityPageHeader.svelte';
	import { seedProvenanceResearchProject } from '$lib/dev/provenance-research-seed.js';

	let { data } = $props();

	let running = $state(false);
	let runError = $state('');
	let runSuccess = $state(null);

	const existingRecordCount = $derived(
		['objects', 'actors', 'events', 'references'].reduce(
			(total, entity) => total + Number(data.projectSummary?.[entity] ?? 0),
			0
		)
	);
	const canRunSeed = $derived(!running && existingRecordCount === 0);

	async function handleRunSeed() {
		if (!canRunSeed) {
			return;
		}

		running = true;
		runError = '';
		runSuccess = null;

		try {
			runSuccess = await seedProvenanceResearchProject(data.projectId);
			await invalidateAll();
		} catch (error) {
			runError = error instanceof Error ? error.message : String(error);
		} finally {
			running = false;
		}
	}
</script>

<svelte:head>
	<title>Seed Provenance Research Sample</title>
</svelte:head>

<EntityPageHeader title="Seed Provenance Research Sample" icon="database-add"></EntityPageHeader>

<section class="card border-secondary-subtle mb-3">
	<div class="card-body d-flex flex-column gap-4">
		<div class="d-flex flex-column gap-2">
			<h2 class="h4 mb-0">Development-only project seed</h2>
			<p class="mb-0 text-body-secondary">
				This imports the bundled provenance research sample into the current project, creates one
				owner actor per institution, approximates source EDTF values to valid level 1 dates, and
				stores image URLs in import media for later reconciliation.
			</p>
			<p class="mb-0 small text-body-secondary">
				Source: {data.seedSummary.sourcePath}
			</p>
		</div>

		<div class="row g-3">
			<div class="col-6 col-lg-2">
				<div class="rounded border border-secondary-subtle bg-body-tertiary p-3 h-100">
					<div class="small text-body-secondary">Objects</div>
					<div class="fs-4 fw-semibold">{data.seedSummary.objects}</div>
				</div>
			</div>
			<div class="col-6 col-lg-2">
				<div class="rounded border border-secondary-subtle bg-body-tertiary p-3 h-100">
					<div class="small text-body-secondary">Institutions</div>
					<div class="fs-4 fw-semibold">{data.seedSummary.institutions}</div>
				</div>
			</div>
			<div class="col-6 col-lg-2">
				<div class="rounded border border-secondary-subtle bg-body-tertiary p-3 h-100">
					<div class="small text-body-secondary">Actors</div>
					<div class="fs-4 fw-semibold">{data.seedSummary.actors}</div>
				</div>
			</div>
			<div class="col-6 col-lg-2">
				<div class="rounded border border-secondary-subtle bg-body-tertiary p-3 h-100">
					<div class="small text-body-secondary">Events</div>
					<div class="fs-4 fw-semibold">{data.seedSummary.events}</div>
				</div>
			</div>
			<div class="col-12 col-lg-4">
				<div class="rounded border border-secondary-subtle bg-body-tertiary p-3 h-100">
					<div class="small text-body-secondary">Raw provenance rows</div>
					<div class="fs-4 fw-semibold">{data.seedSummary.rawProvenanceEvents}</div>
				</div>
			</div>
		</div>

		<div class={`alert mb-0 ${existingRecordCount === 0 ? 'alert-secondary' : 'alert-warning'}`}>
			{#if existingRecordCount === 0}
				This project is empty and ready for the seed.
			{:else}
				This seed only runs against an empty project. Current records: {existingRecordCount}.
			{/if}
		</div>

		{#if runError}
			<div class="alert alert-danger mb-0">{runError}</div>
		{/if}

		{#if runSuccess}
			<div class="alert alert-success mb-0 d-flex flex-column gap-1">
				<div>
					Imported {runSuccess.objects} objects, {runSuccess.actors} actors, {runSuccess.events} events,
					and {runSuccess.objectEvents} object-event links.
				</div>
				<div class="small">Raw provenance rows processed: {runSuccess.rawProvenanceEvents}</div>
			</div>
		{/if}

		<div class="d-flex flex-wrap gap-2">
			<BaseButton
				class="btn btn-primary"
				icon="database-add"
				text={running ? 'Importing sample...' : 'Run seed'}
				onClick={handleRunSeed}
				disabled={!canRunSeed}
				loading={running}
			/>
		</div>
	</div>
</section>
