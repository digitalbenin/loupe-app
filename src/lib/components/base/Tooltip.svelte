<script>
	import { Tooltip } from 'bits-ui';

	let {
		open = $bindable(false),
		children,
		trigger,
		rootProps = {},
		triggerProps = {},
		...restProps
	} = $props();

	let mouseX = $state(0);
	let wrapperRef = $state();

	// Virtual element — follows mouse X, uses wrapper Y for vertical anchor
	const mouseAnchor = {
		getBoundingClientRect() {
			const rect =
				wrapperRef?.getBoundingClientRect() ??
				DOMRect.fromRect({ width: 0, height: 0, x: 0, y: 0 });
			return DOMRect.fromRect({ width: 0, height: rect.height, x: mouseX, y: rect.y });
		}
	};
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	bind:this={wrapperRef}
	onmousemove={(e) => {
		mouseX = e.clientX;
	}}
>
	<Tooltip.Root bind:open {...rootProps}>
		<Tooltip.Trigger {...triggerProps}>
			{#snippet child({ props })}
				{@render trigger(props)}
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Portal>
			<Tooltip.Content
				style="z-index: 9999;"
				sideOffset={4}
				customAnchor={mouseAnchor}
				updatePositionStrategy="always"
			>
				<!-- <Tooltip.Arrow /> -->
				<div class="bg-white border shadow-sm py-1 px-2 rounded fs-7">
					{@render children?.()}
				</div>
			</Tooltip.Content>
		</Tooltip.Portal>
	</Tooltip.Root>
</div>

<style>
	.fs-7 {
		font-size: 0.75rem;
	}
</style>
