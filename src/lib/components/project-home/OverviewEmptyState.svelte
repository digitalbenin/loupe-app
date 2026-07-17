<script>
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { IconCubeSend, IconCalendarPlus } from '@tabler/icons-svelte';
	import OverviewQuickActionCard from './OverviewQuickActionCard.svelte';

	let { projectId } = $props();

	const quickActions = $derived([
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
		}
	]);
</script>

<div class="d-flex flex-column gap-4 p-4">
	<div class="d-flex flex-column gap-2" style="max-width: 51.6875rem;">
		<h1
			class="h1 mb-0"
			style="font-family: 'Crimson Pro', serif; line-height: 1.2; letter-spacing: -0.02em;"
		>
			Where would you like to begin?
		</h1>
		<p class="mb-0">
			Loupe helps you connect cultural objects across institutions — linking collections,
			vocabularies, and sources in one structured workspace.
		</p>
	</div>

	<div class="d-flex flex-column gap-2">
		<p class="mb-0">Quick actions</p>
		<div class="row g-3">
			{#each quickActions as action (action.key)}
				<div class="col-12 col-md-6">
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
</div>
