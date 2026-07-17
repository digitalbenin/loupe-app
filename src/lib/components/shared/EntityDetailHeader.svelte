<script>
	import {
		IconBox,
		IconCalendarEvent,
		IconUsersGroup,
		IconBooks,
		IconChevronDown
	} from '@tabler/icons-svelte';

	let { entityKey, entityLabel, title, status = '', headerActions } = $props();

	const iconMap = {
		objects: IconBox,
		events: IconCalendarEvent,
		actors: IconUsersGroup,
		references: IconBooks
	};

	const IconComponent = $derived(iconMap[entityKey] ?? IconBox);
</script>

<section
	class="bg-transparent border-bottom border-secondary-subtle d-flex align-items-start justify-content-between gap-3 px-4 py-3 mb-0 mx-n4 mt-n4"
>
	<div class="d-flex flex-column gap-2">
		<div class="d-flex align-items-center gap-1">
			<IconComponent size={16} stroke={1.5} class="text-body-secondary" />
			<span class="small text-body-secondary">{entityLabel}</span>
		</div>
		<div class="d-flex align-items-center gap-2 flex-wrap">
			<h2
				class="h2 mb-0"
				style="font-family: 'Crimson Pro', serif; line-height: 1.2; letter-spacing: -0.02em;"
			>
				{title}
			</h2>
			{#if status}
				<span
					class="badge rounded-pill fw-normal"
					style="background-color: #eddba6; color: #54420d;"
				>
					{status}
				</span>
			{/if}
		</div>
	</div>

	{#if headerActions}
		<div class="d-flex align-items-center gap-2 flex-shrink-0">
			{@render headerActions()}
		</div>
	{/if}
</section>
