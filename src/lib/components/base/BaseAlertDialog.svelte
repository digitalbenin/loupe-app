<script>
	import { fade } from 'svelte/transition';
	import { AlertDialog } from 'bits-ui';
	import { onDestroy } from 'svelte';

	let {
		open = $bindable(false),
		children,
		contentProps,
		buttonProps,
		title,
		trigger,
		description,
		footer,
		size = '',
		...restProps
	} = $props();
</script>

<AlertDialog.Root bind:open {...restProps} class="modal d-block">
	{#if buttonProps || trigger}
		<AlertDialog.Trigger {...buttonProps}>
			{@render trigger()}
		</AlertDialog.Trigger>
	{/if}
	<AlertDialog.Portal>
		<AlertDialog.Overlay forceMount>
			{#snippet child({ props, open })}
				{#if open}
					<div {...props} class="modal-backdrop show" transition:fade></div>
				{/if}
			{/snippet}
		</AlertDialog.Overlay>
		<AlertDialog.Content
			{...contentProps}
			forceMount
			restoreScrollDelay={200}
			onInteractOutside={(e) => e.preventDefault()}
		>
			{#snippet child({ props, open })}
				{#if open}
					<div {...props} class="modal d-block" transition:fade>
						<div class={`modal-dialog modal-dialog-scrollable ${size ? ` modal-${size}` : ''}`}>
							<div class="modal-content">
								{#if title}
									<AlertDialog.Title class="modal-header">
										<h1
											class="modal-title fs-5 text-truncate flex-grow-1 me-2"
											style="font-family: var(--bs-font-sans-serif);"
										>
											{@render title?.()}
										</h1>
										<AlertDialog.Cancel class="btn-close flex-shrink-0"></AlertDialog.Cancel>
									</AlertDialog.Title>
								{/if}
								<div class="modal-body">
									<AlertDialog.Description>
										{@render description()}
									</AlertDialog.Description>
									{@render children?.()}
								</div>

								{#if footer}
									<div class="modal-footer">
										{@render footer()}
									</div>
								{/if}
							</div>
						</div>
					</div>
				{/if}
			{/snippet}
		</AlertDialog.Content>
	</AlertDialog.Portal>
</AlertDialog.Root>
