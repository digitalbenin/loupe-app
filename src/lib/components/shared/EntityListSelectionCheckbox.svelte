<script>
	let {
		checked = false,
		indeterminate = false,
		disabled = false,
		ariaLabel = 'Select row',
		onChange = () => {},
		class: customClass = ''
	} = $props();
</script>

<input
	class={`form-check-input m-0 ${customClass}`.trim()}
	type="checkbox"
	{checked}
	{disabled}
	{indeterminate}
	aria-label={ariaLabel}
	onchange={(event) => onChange(event.currentTarget.checked)}
/>