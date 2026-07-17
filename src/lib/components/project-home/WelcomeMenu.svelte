<script>
	import { resolve } from '$app/paths';
	import { IconNewSection, IconFileImport, IconDownload, IconSchool } from '@tabler/icons-svelte';

	let { onCreate, onImport } = $props();
</script>

<div class="d-flex flex-column gap-3">
	<p class="fs-8 text-uppercase mt-2 pt-1 mb-0 fw-normal text-body">Start from here</p>
	<div class="d-flex flex-column gap-3">
		<button
			onclick={onCreate}
			class="d-flex gap-1 align-items-center w-100 text-start border-0 bg-transparent py-1"
			style="height: 48px;"
		>
			<div
				class="bg-body-tertiary rounded-4 d-flex align-items-center justify-content-center p-1 flex-shrink-0"
			>
				<IconNewSection size={32} />
			</div>
			<span class="h4 mb-0 fw-normal">Create a new project</span>
		</button>
		<button
			onclick={onImport}
			class="d-flex gap-1 align-items-center w-100 text-start border-0 bg-transparent py-1"
			style="height: 48px;"
		>
			<div
				class="bg-body-tertiary rounded-4 d-flex align-items-center justify-content-center p-1 flex-shrink-0"
			>
				<IconFileImport size={32} />
			</div>
			<span class="h4 mb-0 fw-normal">Import a project</span>
		</button>
		<a
			href={resolve('/import-samples/provenance_research_update.json')}
			download
			class="d-flex gap-1 align-items-center w-100 text-start text-decoration-none text-body py-1"
			style="height: 48px;"
		>
			<div
				class="bg-body-tertiary rounded-4 d-flex align-items-center justify-content-center p-1 flex-shrink-0"
			>
				<IconDownload size={32} />
			</div>
			<span class="h4 mb-0 fw-normal">Download a sample project</span>
		</a>
		<div class="d-flex gap-1 align-items-center w-100 py-1" style="height: 48px;">
			<div
				class="bg-body-tertiary rounded-4 d-flex align-items-center justify-content-center p-1 flex-shrink-0"
			>
				<IconSchool size={32} />
			</div>
			<span class="h4 mb-0 fw-normal text-body-secondary">Tutorials</span>
		</div>
	</div>
</div>
