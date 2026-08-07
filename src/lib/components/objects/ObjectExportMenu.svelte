<script>
	import { IconChevronDown, IconDownload } from '@tabler/icons-svelte';
	import BaseDropdownMenu from '$lib/components/base/BaseDropdownMenu.svelte';
	import { downloadObjectReport } from '$lib/services/object-report.js';
	import {
		exportObjectMetadataCsv,
		exportProvenanceEventsCsv,
		exportProvenanceEventsJson
	} from '$lib/services/object-exports.js';

	let { record, linkedEvents = [], selectOptions = {} } = $props();

	let exportingAction = $state(null);
	let exportError = $state('');

	const items = [
		{
			key: 'pdf',
			label: 'Export PDF report',
			run: () => downloadObjectReport({ record, linkedEvents, selectOptions })
		},
		{
			key: 'metadata-csv',
			label: 'Export object metadata (CSV)',
			run: () => exportObjectMetadataCsv({ record, selectOptions })
		},
		{
			key: 'events-csv',
			label: 'Export provenance events (CSV)',
			run: () => exportProvenanceEventsCsv({ record, linkedEvents })
		},
		{
			key: 'events-json',
			label: 'Export provenance events (JSON)',
			run: () => exportProvenanceEventsJson({ record, linkedEvents })
		}
	];

	async function handleItem(item) {
		if (exportingAction) return;
		exportingAction = item.key;
		exportError = '';
		try {
			await item.run();
		} catch (error) {
			console.error(`Object export failed (${item.key})`, error);
			exportError = 'Could not generate the export. Please try again.';
		} finally {
			exportingAction = null;
		}
	}
</script>

<BaseDropdownMenu
	triggerClass="btn btn-sm btn-secondary d-flex align-items-center gap-2"
	contentProps={{ style: 'right: 0; left: auto; min-width: 220px;' }}
	side="bottom"
	align="end"
	sideOffset={4}
>
	{#snippet trigger()}
		<IconDownload size={14} stroke={1.5} />
		<span>Export object</span>
		<IconChevronDown size={14} stroke={1.5} />
	{/snippet}
	{#snippet children({ close })}
		{#each items as item (item.key)}
			<button
				class="dropdown-item rounded px-2 py-1 cursor-pointer d-flex align-items-center gap-2"
				disabled={exportingAction !== null}
				onclick={() => {
					close();
					handleItem(item);
				}}
			>
				<IconDownload size={14} stroke={1.5} />
				{exportingAction === item.key ? 'Exporting…' : item.label}
			</button>
		{/each}
	{/snippet}
</BaseDropdownMenu>

{#if exportError}
	<div class="alert alert-danger mt-2 mb-0">{exportError}</div>
{/if}
