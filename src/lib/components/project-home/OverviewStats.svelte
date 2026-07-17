<script>
	import { IconBox, IconCalendarEvent, IconUsersGroup, IconBooks } from '@tabler/icons-svelte';

	let { objectsCount, eventsCount, actorsCount, referencesCount } = $props();

	const stats = $derived([
		{
			key: 'objects',
			label: 'Objects',
			count: objectsCount,
			iconComponent: IconBox,
			bgClass: 'bg-info-subtle',
			textClass: 'text-info'
		},
		{
			key: 'events',
			label: 'Provenance events',
			count: eventsCount,
			iconComponent: IconCalendarEvent,
			bgClass: 'bg-danger-subtle',
			textClass: 'text-danger'
		},
		{
			key: 'actors',
			label: 'Actors',
			count: actorsCount,
			iconComponent: IconUsersGroup,
			bgClass: 'bg-primary-subtle',
			textClass: 'text-primary'
		},
		{
			key: 'references',
			label: 'References',
			count: referencesCount,
			iconComponent: IconBooks,
			bgClass: 'bg-warning-subtle',
			textClass: 'text-warning'
		}
	]);
</script>

<div class="d-flex flex-column gap-2">
	<p class="mb-0">Overview</p>
	<div class="card border-secondary-subtle" style="border-radius: 1rem;">
		<div class="card-body p-0">
			<div class="row g-0">
				{#each stats as stat, index (stat.key)}
					<div class="col-6 col-lg-3">
						<div
							class="d-flex flex-column gap-2 p-3"
							class:border-end={index < 3}
							class:border-secondary-subtle={index < 3}
						>
							<div class="d-flex align-items-center gap-2">
								<div class="flex-grow-1">
									<p
										class="mb-0 display-5"
										style="font-family: 'Inter', sans-serif; line-height: 1.2;"
									>
										{stat.count}
									</p>
								</div>
								<div
									class="d-inline-flex align-items-center justify-content-center flex-shrink-0 p-2 {stat.bgClass}"
									style="width: 4rem; height: 4rem; border-radius: 1rem;"
								>
									<stat.iconComponent size={32} stroke={1.5} class={stat.textClass}
									></stat.iconComponent>
								</div>
							</div>
							<p class="mb-0">{stat.label}</p>
						</div>
					</div>
				{/each}
			</div>
		</div>
	</div>
</div>
