<script module>
	import { Tabs as TabsModule } from 'bits-ui';
	export const Trigger = TabsModule.Trigger;
	export const Content = TabsModule.Content;
</script>

<script>
	import { Tabs } from 'bits-ui';

	let {
		value = $bindable(),
		tabs = [],
		type = 'tabs',
		triggers,
		children,
		vertical = false,
		justified = false,
		fill = false,
		orientation = 'horizontal',
		activationMode = 'automatic',
		disabled = false,
		loop = true,
		listClass = '',
		contentClass = '',
		triggerClass = '',
		...restProps
	} = $props();

	// Determine nav classes based on props
	const navClasses = $derived.by(() => {
		const classes = ['nav', `nav-${type}`];
		if (vertical) classes.push('flex-column');
		if (justified) classes.push('nav-justified');
		if (fill) classes.push('nav-fill');
		if (listClass) classes.push(listClass);
		return classes.join(' ');
	});
</script>

<Tabs.Root bind:value {orientation} {activationMode} {disabled} {loop} {...restProps}>
	<Tabs.List class={navClasses}>
		{#if triggers}
			{@render triggers()}
		{:else}
			{#each tabs as tab (tab.value)}
				<Tabs.Trigger
					value={tab.value}
					disabled={tab.disabled}
					class="nav-link {tab.disabled ? 'disabled' : ''} {triggerClass}"
				>
					{#if tab.label}
						{tab.label}
					{:else if tab.labelSnippet}
						{@render tab.labelSnippet()}
					{/if}
				</Tabs.Trigger>
			{/each}
		{/if}
	</Tabs.List>

	{#if children}
		{@render children()}
	{:else}
		{#each tabs as tab (tab.value)}
			<Tabs.Content value={tab.value} class="mt-3 {contentClass}">
				{#if tab.content}
					{tab.content}
				{:else if tab.contentSnippet}
					{@render tab.contentSnippet()}
				{/if}
			</Tabs.Content>
		{/each}
	{/if}
</Tabs.Root>

<style>
	/* :global(.nav-link[data-state='active']),
	:global([data-tabs-trigger][data-state='active']) {
		background-color: var(--bs-nav-pills-link-active-bg);
		color: var(--bs-nav-pills-link-active-color);
	} */
</style>
