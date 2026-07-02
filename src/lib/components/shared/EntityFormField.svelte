<script>
	import BaseInput from '$lib/components/base/BaseInput.svelte';
	import BaseKeyValueEditor from '$lib/components/base/BaseKeyValueEditor.svelte';
	import BaseSelect from '$lib/components/base/BaseSelect.svelte';
	import BaseTextArea from '$lib/components/base/BaseTextArea.svelte';
	import BaseUrlListEditor from '$lib/components/base/BaseUrlListEditor.svelte';
	import EdtfIntervalField from '$lib/components/shared/EdtfIntervalField.svelte';
	import EntityMediaField from '$lib/components/shared/EntityMediaField.svelte';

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
	<label class="form-label fw-semibold mb-1" for={field.name}>
		{field.label}{required ? ' *' : ''}
	</label>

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
		<EntityMediaField
			id={field.name}
			existingUrls={Array.isArray(value) ? value : []}
			accept={field.accept ?? 'image/*,video/*,audio/*'}
			{files}
			{onFilesSelected}
			{onRemoveExisting}
			{onRemoveFile}
		/>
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
