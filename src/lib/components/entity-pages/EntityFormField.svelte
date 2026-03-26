<script>
	import BaseInput from '$lib/components/base/BaseInput.svelte';
	import BaseKeyValueEditor from '$lib/components/base/BaseKeyValueEditor.svelte';
	import BaseSelect from '$lib/components/base/BaseSelect.svelte';
	import BaseTextArea from '$lib/components/base/BaseTextArea.svelte';
	import EdtfIntervalField from './EdtfIntervalField.svelte';
	import EntityMediaField from './EntityMediaField.svelte';

	let {
		field,
		value = $bindable(),
		selectItems = [],
		files = [],
		onFilesSelected = () => {},
		onRemoveExisting = () => {},
		onRemoveFile = () => {}
	} = $props();
</script>

<div>
	<label class="form-label fw-semibold mb-1" for={field.name}>{field.label}</label>

	{#if field.type === 'textarea'}
		<BaseTextArea id={field.name} rows={3} bind:value customClass="w-100" />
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
			items={selectItems}
			placeholder={`Select ${field.label}...`}
			inputClass="w-100"
		/>
	{:else if field.type === 'edtf-interval'}
		<EdtfIntervalField id={field.name} bind:value />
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
			bind:value
			required={field.required}
			readonly={field.readOnly}
			disabled={field.readOnly}
			customClass="w-100"
		/>
	{/if}
</div>