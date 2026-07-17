<script>
	import OverviewEmptyState from '$lib/components/project-home/OverviewEmptyState.svelte';
	import OverviewQuickActions from '$lib/components/project-home/OverviewQuickActions.svelte';
	import OverviewStats from '$lib/components/project-home/OverviewStats.svelte';
	import OverviewRecentObjects from '$lib/components/project-home/OverviewRecentObjects.svelte';
	import { downloadProjectBackup } from '$lib/services/project-backup.js';

	let { data } = $props();

	const isEmpty = $derived(data.objectsCount === 0 && data.eventsCount === 0);

	async function handleDownloadBackup() {
		try {
			await downloadProjectBackup(data.projectId);
		} catch (error) {
			// Error handling is done in the layout's backup error banner
			console.error('Backup download failed:', error);
		}
	}
</script>

<svelte:head>
	<title>{data.project.title} - Overview</title>
</svelte:head>

{#if isEmpty}
	<OverviewEmptyState projectId={data.projectId} />
{:else}
	<div class="d-flex flex-column gap-3 pb-4">
		<h1
			class="h1 mb-0"
			style="font-family: 'Crimson Pro', serif; line-height: 1.2; letter-spacing: -0.02em;"
		>
			{data.project.title} overview
		</h1>

		<OverviewQuickActions projectId={data.projectId} onDownloadBackup={handleDownloadBackup} />

		<OverviewStats
			objectsCount={data.objectsCount}
			eventsCount={data.eventsCount}
			actorsCount={data.actorsCount}
			referencesCount={data.referencesCount}
		/>

		<OverviewRecentObjects projectId={data.projectId} recentObjects={data.recentObjects} />
	</div>
{/if}
