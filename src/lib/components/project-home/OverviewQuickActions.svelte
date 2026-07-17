<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { IconEye, IconCubeSend, IconCalendarPlus, IconDeviceFloppy } from '@tabler/icons-svelte';
	import OverviewQuickActionCard from './OverviewQuickActionCard.svelte';

	let { projectId, onDownloadBackup } = $props();

	const quickActions = $derived([
		{
			key: 'explore-timeline',
			title: 'Explore the timeline',
			description: 'See how your objects moved between people, places, and institutions over time.',
			iconComponent: IconEye,
			onClick: () => goto(resolve(`/projects/${projectId}/timeline`))
		},
		{
			key: 'add-object',
			title: 'Add a new object',
			description: 'Bring a new object into the project and begin tracing its history.',
			iconComponent: IconCubeSend,
			onClick: () => goto(resolve(`/projects/${projectId}/objects/create`))
		},
		{
			key: 'add-event',
			title: 'Add a new event',
			description: "Record a transfer, sale, or change of custody in an object's history.",
			iconComponent: IconCalendarPlus,
			onClick: () => goto(resolve(`/projects/${projectId}/events/create`))
		},
		{
			key: 'save-project',
			title: 'Save project file',
			description:
				'The project is stored in your browser memory. Keep a copy of the project wherever you like and import it from any device/browser.',
			iconComponent: IconDeviceFloppy,
			onClick: onDownloadBackup
		}
	]);
</script>

<div class="d-flex flex-column gap-2">
	<p class="mb-0">Quick actions</p>
	<div class="row g-3">
		{#each quickActions as action (action.key)}
			<div class="col-6 col-lg-3">
				<OverviewQuickActionCard
					iconComponent={action.iconComponent}
					title={action.title}
					description={action.description}
					onClick={action.onClick}
				/>
			</div>
		{/each}
	</div>
</div>
