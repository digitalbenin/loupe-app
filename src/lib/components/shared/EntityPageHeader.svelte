<script>
	import {
		IconBox,
		IconCalendarEvent,
		IconUsersGroup,
		IconBooks,
		IconPhotoUp,
		IconTableExport,
		IconTableImport
	} from '@tabler/icons-svelte';

	let {
		title,
		description,
		icon,
		headerBgClass = 'bg-primary-subtle',
		headerTextClass = 'text-primary'
	} = $props();

	const iconMap = {
		objects: IconBox,
		events: IconCalendarEvent,
		actors: IconUsersGroup,
		references: IconBooks,
		images: IconPhotoUp,
		'photo-up': IconPhotoUp,
		'photo-export': IconPhotoUp,
		download: IconTableExport,
		boxes: IconTableImport
	};

	const IconComponent = $derived(iconMap[icon] ?? IconBox);
</script>

<section
	class="bg-white border-bottom border-secondary-subtle d-flex flex-column gap-3 px-4 py-3 mb-0 mx-n4 mt-n4"
>
	<div class="d-flex align-items-center gap-2">
		<div
			class="d-inline-flex align-items-center justify-content-center p-2 {headerBgClass}"
			style="width: 48px; height: 48px; border-radius: 1rem;"
		>
			<IconComponent size={32} stroke={1.5} class={headerTextClass}></IconComponent>
		</div>
		<h1
			class="h1 mb-0"
			style="font-family: 'Crimson Pro', serif; line-height: 1.2; letter-spacing: -0.02em;"
		>
			{title}
		</h1>
	</div>
	{#if description}
		<p class="mb-0 small text-body-secondary">{description}</p>
	{/if}
</section>
