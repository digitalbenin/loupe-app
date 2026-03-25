<script>
	let {
		text,
		value,
		customClass = null,
		class: className = null,
		style: customStyle = ''
	} = $props();

	const badgeClass = $derived(className ?? customClass ?? 'badge bg-primary');
</script>

<span class={`badge rounded-pill px-3 ${badgeClass}`} style={customStyle}>
	{text || value}
</span>
