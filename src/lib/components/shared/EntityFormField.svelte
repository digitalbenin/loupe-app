<script>
	import BaseInput from '$lib/components/base/BaseInput.svelte';
	import BaseKeyValueEditor from '$lib/components/base/BaseKeyValueEditor.svelte';
	import BaseSelect from '$lib/components/base/BaseSelect.svelte';
	import BaseTextArea from '$lib/components/base/BaseTextArea.svelte';
	import BaseUrlListEditor from '$lib/components/base/BaseUrlListEditor.svelte';
	import EdtfIntervalField from '$lib/components/shared/EdtfIntervalField.svelte';
	import MediaUploadSection from '$lib/components/shared/MediaUploadSection.svelte';
	import AssetViewer from '$lib/components/assets/AssetViewer.svelte';
	import { getAssetDisplayName } from '$lib/services/assets.js';

	function getSupportedFormats(accept) {
		if (!accept) return ['JPG', 'PNG', 'WEBP'];
		const formats = [];
		const parts = accept.split(',').map((p) => p.trim().toLowerCase());

		for (const part of parts) {
			if (part === 'image/*' || part === '.jpg' || part === '.jpeg' || part === 'image/jpeg') {
				if (!formats.includes('JPG')) formats.push('JPG');
			}
			if (part === 'image/*' || part === '.png' || part === 'image/png') {
				if (!formats.includes('PNG')) formats.push('PNG');
			}
			if (part === 'image/*' || part === '.webp' || part === 'image/webp') {
				if (!formats.includes('WEBP')) formats.push('WEBP');
			}
			if (part === 'image/*' || part === '.gif' || part === 'image/gif') {
				if (!formats.includes('GIF')) formats.push('GIF');
			}
			if (part === 'video/*' || part === '.mp4' || part === 'video/mp4') {
				if (!formats.includes('MP4')) formats.push('MP4');
			}
			if (part === 'video/*' || part === '.mov' || part === 'video/quicktime') {
				if (!formats.includes('MOV')) formats.push('MOV');
			}
			if (part === 'audio/*' || part === '.mp3' || part === 'audio/mpeg') {
				if (!formats.includes('MP3')) formats.push('MP3');
			}
			if (part === '.pdf' || part === 'application/pdf') {
				if (!formats.includes('PDF')) formats.push('PDF');
			}
		}

		return formats.length ? formats : ['JPG', 'PNG', 'WEBP'];
	}

	let {
		field,
		value = $bindable(),
		error = '',
		required = false,
		selectItems = [],
		files = [],
		showSecondaryEdtfSummary = false,
		onFilesSelected = () => {},
		onRemoveExisting = () => {},
		onRemoveFile = () => {}
	} = $props();

	const entitySelectItems = $derived.by(() => {
		if (field.type !== 'entity-select' || required) {
			return selectItems;
		}

		return [
			{
				value: '',
				label: field.clearLabel ?? `No ${String(field.label ?? 'selection').toLowerCase()}`
			},
			...selectItems
		];
	});
</script>

<div>
	{#if field.type !== 'files'}
		<label
			class="form-label fw-semibold pb-2 d-flex align-items-center gap-1 mb-0"
			for={field.name}
		>
			<span>{field.label}</span>
			{#if required}
				<span class="text-danger">*</span>
			{/if}
		</label>
	{/if}

	{#if field.type === 'textarea'}
		<BaseTextArea
			id={field.name}
			rows={3}
			bind:value
			{required}
			aria-invalid={Boolean(error)}
			aria-describedby={error ? `${field.name}-error` : undefined}
			customClass="w-100"
		/>
	{:else if field.type === 'url-list'}
		<BaseUrlListEditor
			bind:entries={value}
			valueLabel={field.label}
			valueType={field.inputType ?? 'url'}
			valuePlaceholder={field.placeholder ?? 'https://example.org'}
		/>
	{:else if field.type === 'json'}
		<BaseKeyValueEditor
			bind:entries={value}
			keyLabel={field.keyLabel ?? 'Key'}
			valueLabel={field.valueLabel ?? 'Value'}
			valueType={field.valueType ?? 'text'}
		/>
	{:else if field.type === 'entity-select'}
		<BaseSelect
			id={field.name}
			bind:value
			items={entitySelectItems}
			placeholder={field.placeholder ?? `Select ${field.label}...`}
			inputClass="w-100"
		/>
	{:else if field.type === 'select'}
		<BaseSelect
			id={field.name}
			bind:value
			items={field.options ?? []}
			placeholder={field.placeholder ?? `Select ${field.label}...`}
			inputClass="w-100"
		/>
	{:else if field.type === 'edtf-interval'}
		<EdtfIntervalField id={field.name} bind:value showSecondarySummary={showSecondaryEdtfSummary} />
	{:else if field.type === 'files'}
		<MediaUploadSection
			id={field.name}
			title={`${field.label}${required ? ' *' : ''}`}
			supportedFormats={getSupportedFormats(field.accept)}
			files={[...(Array.isArray(value) ? value : []), ...files]}
			onFilesDrop={(fileList) => onFilesSelected(field.name, fileList)}
			onLinkMedia={() => document.getElementById(field.name)?.click()}
		>
			{#each Array.isArray(value) ? value : [] as assetUrl, index (`${assetUrl}-${index}`)}
				<div
					class="position-relative d-inline-flex flex-column align-items-center"
					style="width: 172px; height: 172px;"
				>
					<AssetViewer url={assetUrl} size={172} />
					<button
						type="button"
						class="btn btn-sm btn-danger position-absolute top-0 end-0 rounded-circle p-0 d-flex align-items-center justify-content-center shadow-sm"
						style="width: 24px; height: 24px; transform: translate(30%, -30%); z-index: 10;"
						onclick={() => onRemoveExisting(field.name, index)}
						aria-label="Remove existing asset"
					>
						<i class="bi bi-x fs-6"></i>
					</button>
					<div
						class="small text-body-secondary text-truncate text-center mt-1 w-100"
						title={getAssetDisplayName(assetUrl)}
					>
						{getAssetDisplayName(assetUrl)}
					</div>
				</div>
			{/each}

			{#each files as file, index (`${file.name}-${file.lastModified}-${index}`)}
				<div
					class="position-relative d-inline-flex flex-column align-items-center"
					style="width: 172px; height: 172px;"
				>
					<AssetViewer {file} size={172} />
					<button
						type="button"
						class="btn btn-sm btn-danger position-absolute top-0 end-0 rounded-circle p-0 d-flex align-items-center justify-content-center shadow-sm"
						style="width: 24px; height: 24px; transform: translate(30%, -30%); z-index: 10;"
						onclick={() => onRemoveFile(field.name, index)}
						aria-label="Remove newly selected asset"
					>
						<i class="bi bi-x fs-6"></i>
					</button>
					<div
						class="small text-body-secondary text-truncate text-center mt-1 w-100"
						title={getAssetDisplayName(file)}
					>
						{getAssetDisplayName(file)}
					</div>
				</div>
			{/each}
		</MediaUploadSection>
	{:else}
		<BaseInput
			id={field.name}
			type={field.inputType ?? (field.type === 'url' ? 'url' : 'text')}
			bind:value
			{required}
			readonly={field.readOnly}
			disabled={field.readOnly}
			aria-invalid={Boolean(error)}
			aria-describedby={error ? `${field.name}-error` : undefined}
			customClass="w-100"
		/>
	{/if}

	{#if error && field.type !== 'edtf-interval'}
		<div id={`${field.name}-error`} class="small text-danger mt-1">{error}</div>
	{/if}
</div>
