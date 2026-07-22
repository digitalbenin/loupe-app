<script>
	import { IconUpload, IconPlus, IconInfoCircle } from '@tabler/icons-svelte';

	let {
		id = '',
		sectionLabel = '',
		title = '',
		supportedFormats = [],
		files = [],
		fullWidth = false,
		showLinkMedia = true,
		onFilesDrop = () => {},
		onLinkMedia = () => {},
		infoTooltip = '',
		children
	} = $props();

	const inputId = $derived(id || `media-upload-input-${Math.random().toString(36).slice(2, 9)}`);

	let isDragging = $state(false);
	let dragCounter = $state(0);

	function handleDragOver(e) {
		e.preventDefault();
	}

	function handleDragEnter(e) {
		e.preventDefault();
		dragCounter++;
		isDragging = true;
	}

	function handleDragLeave(e) {
		e.preventDefault();
		dragCounter--;
		if (dragCounter === 0) {
			isDragging = false;
		}
	}

	function handleDrop(e) {
		e.preventDefault();
		dragCounter = 0;
		isDragging = false;
		if (e.dataTransfer?.files?.length) {
			onFilesDrop(e.dataTransfer.files);
		}
	}

	function openFilePicker() {
		document.getElementById(inputId)?.click();
	}

	function handleFileInputChange(e) {
		if (e.target.files?.length) {
			onFilesDrop(e.target.files);
			e.target.value = '';
		}
	}
</script>

<div
	class="d-flex flex-column gap-3"
	role="region"
	aria-label={sectionLabel}
	ondragover={handleDragOver}
	ondragenter={handleDragEnter}
	ondragleave={handleDragLeave}
	ondrop={handleDrop}
>
	{#if sectionLabel}
		<p class="fs-8 text-uppercase mb-0" style="letter-spacing: 2px;">{sectionLabel}</p>
	{/if}

	<div class="d-flex align-items-center justify-content-between">
		<div class="d-flex gap-1 align-items-center pb-2">
			<span class="mb-0">{title}</span>
			{#if infoTooltip}
				<span title={infoTooltip} class="d-flex align-items-center">
					<IconInfoCircle size={16} />
				</span>
			{/if}
		</div>
		{#if showLinkMedia}
			<button
				type="button"
				class="btn btn-sm btn-outline-secondary d-flex align-items-center gap-2"
				onclick={onLinkMedia}
			>
				<IconPlus size={14} />
				<span>Link media</span>
			</button>
		{/if}
	</div>

	<input id={inputId} class="d-none" type="file" multiple onchange={handleFileInputChange} />

	{#if files.length === 0}
		<div
			role="button"
			tabindex="0"
			class="d-flex flex-column gap-3 align-items-center justify-content-center px-2 py-4 border border-dashed rounded-4 bg-transparent {isDragging
				? 'border-primary'
				: 'border-secondary-subtle'}"
			style={fullWidth
				? 'width: 100%; height: 200px; cursor: pointer;'
				: 'width: 200px; aspect-ratio: 1 / 1; cursor: pointer;'}
			onclick={openFilePicker}
			onkeydown={(e) => {
				if (e.key === 'Enter' || e.key === ' ') {
					e.preventDefault();
					openFilePicker();
				}
			}}
		>
			<span class="text-body-secondary">
				<IconUpload size={24} />
			</span>
			<div class="d-flex flex-column gap-2 align-items-center">
				<p class="mb-0 fw-semibold text-body-secondary">Click to select a file</p>
				<p class="mb-0 text-body-secondary">Or drag and drop here</p>
				<div class="d-flex gap-2 flex-wrap justify-content-center">
					{#each supportedFormats as format}
						<span class="badge bg-secondary text-white">{format}</span>
					{/each}
				</div>
			</div>
		</div>
	{:else}
		<div class="d-flex flex-wrap gap-2 align-items-start">
			{@render children?.()}
			{#if isDragging}
				<div
					class="d-flex align-items-center justify-content-center border border-dashed rounded-4 bg-transparent flex-shrink-0 border-primary"
					style="width: 172px; height: 172px;"
				>
					<span class="text-primary">
						<IconPlus size={24} />
					</span>
				</div>
			{/if}
		</div>
	{/if}
</div>
