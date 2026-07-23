<script>
	let { active = 'left', left, right } = $props();

	const translateX = $derived(active === 'left' ? '0%' : '-50%');

	let container = $state(null);

	$effect(() => {
		active;
		if (container) {
			container.scrollTop = 0;
		}
	});
</script>

<div bind:this={container} class="mt-3 overflow-hidden position-relative">
	<div
		class="d-flex"
		style={`width: 200%; transform: translateX(${translateX}); transition: transform 220ms ease; will-change: transform;`}
	>
		<div
			class="w-50 flex-shrink-0 pe-md-2"
			style="min-width: 0;"
			inert={active !== 'left'}
			aria-hidden={active !== 'left'}
		>
			{@render left()}
		</div>
		<div
			class="w-50 flex-shrink-0 ps-md-2"
			style="min-width: 0;"
			inert={active === 'left'}
			aria-hidden={active === 'left'}
		>
			{@render right()}
		</div>
	</div>
</div>
