<script>
	import { IconInfoCircle, IconTimelineEvent } from '@tabler/icons-svelte';

	let { tabs = [], activeTab = '', onTabChange = () => {}, activity = null } = $props();

	const defaultIcons = {
		info: IconInfoCircle,
		events: IconTimelineEvent
	};
</script>

<aside
	class="bg-white border-start border-secondary-subtle d-flex flex-column gap-4 px-3 py-4 h-100 me-n4"
	style="min-width: 260px;"
>
	<div class="d-flex flex-column gap-2">
		<p
			class="mb-0 text-uppercase small fw-semibold"
			style="letter-spacing: 0.24px; font-size: 12px;"
		>
			About this {tabs[0]?.entityLabel || 'item'}
		</p>
		<nav class="d-flex flex-column gap-1">
			{#each tabs as tab (tab.key)}
				<button
					onclick={() => onTabChange(tab.key)}
					class="d-flex align-items-center gap-2 text-start border-0 w-100 py-1 px-2 rounded-end-2"
					class:bg-body-tertiary={activeTab === tab.key}
					class:bg-transparent={activeTab !== tab.key}
					class:border-start={activeTab === tab.key}
					class:border-3={activeTab === tab.key}
					class:border-primary={activeTab === tab.key}
					style={activeTab === tab.key ? 'border-left-style: solid !important;' : ''}
				>
					{#if tab.iconComponent}
						<tab.iconComponent
							size={20}
							stroke={1.5}
							class={activeTab === tab.key ? 'text-dark' : 'text-body-secondary'}
						/>
					{/if}
					<span
						class="small"
						class:fw-medium={activeTab === tab.key}
						class:text-dark={activeTab === tab.key}
						class:text-body-secondary={activeTab !== tab.key}
					>
						{tab.label}
					</span>
				</button>
			{/each}
		</nav>
	</div>

	{#if activity?.createdAt || activity?.updatedAt}
		<div class="d-flex flex-column gap-2">
			<p
				class="mb-0 text-uppercase small fw-semibold"
				style="letter-spacing: 0.24px; font-size: 12px;"
			>
				Activity
			</p>
			<div class="d-flex flex-column gap-1">
				{#if activity.createdAt}
					<p class="mb-0 small text-body-secondary">
						Creation date: {activity.createdAt}
					</p>
				{/if}
				{#if activity.updatedAt}
					<p class="mb-0 small text-body-secondary">
						Last update: {activity.updatedAt}
					</p>
				{/if}
			</div>
		</div>
	{/if}
</aside>
