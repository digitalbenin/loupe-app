<script>
	import { IconChevronDown, IconDownload } from '@tabler/icons-svelte';
	import BaseDropdownMenu from '$lib/components/base/BaseDropdownMenu.svelte';
	import EntityDetailPage from '$lib/components/shared/EntityDetailPage.svelte';
	import LinkedEventsSection from '$lib/components/shared/LinkedEventsSection.svelte';

	let { data } = $props();
</script>

<EntityDetailPage {data}>
	{#snippet headerActions()}
		<BaseDropdownMenu
			triggerClass="btn btn-sm btn-secondary d-flex align-items-center gap-2"
			contentProps={{ style: 'min-width: 160px;' }}
			side="bottom"
			align="end"
		>
			{#snippet trigger()}
				<IconDownload size={14} stroke={1.5} />
				<span>Export object</span>
				<IconChevronDown size={14} stroke={1.5} />
			{/snippet}
			{#snippet children({ close })}
				<button
					class="dropdown-item rounded px-2 py-1 cursor-pointer d-flex align-items-center gap-2"
					onclick={() => {
						close();
						// TODO: implement export functionality
					}}
				>
					<IconDownload size={14} stroke={1.5} />
					Export object
				</button>
			{/snippet}
		</BaseDropdownMenu>
	{/snippet}
	{#snippet extraSections()}
		<LinkedEventsSection
			entityType="objects"
			linkedEvents={data.linkedData?.linkedEvents ?? []}
			linkedDataError={data.linkedDataError}
			sourceId={data.record.id}
			projectId={data.projectId}
			selectOptions={data.selectOptions}
		/>
	{/snippet}
</EntityDetailPage>
