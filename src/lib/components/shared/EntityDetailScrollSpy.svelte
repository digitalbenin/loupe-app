<script>
	import { IconInfoCircle, IconTimelineEvent } from '@tabler/icons-svelte';

	let { sections = [], activity = null } = $props();

	const defaultIcons = {
		info: IconInfoCircle,
		events: IconTimelineEvent
	};

	let activeKey = $state('');

	// Scrollspy: the active section is the last one whose top has crossed the
	// offset line near the top of the viewport. When the page is scrolled to
	// the very bottom, the last section wins.
	function updateActiveSection() {
		const offset = 120;
		let current = sections[0]?.key ?? '';
		for (const section of sections) {
			const el = document.getElementById(section.key);
			if (!el) continue;
			if (el.getBoundingClientRect().top <= offset) {
				current = section.key;
			}
		}
		const doc = document.documentElement;
		if (window.innerHeight + window.scrollY >= doc.scrollHeight - 2) {
			current = sections[sections.length - 1]?.key ?? current;
		}
		activeKey = current;
	}

	$effect(() => {
		activeKey = sections[0]?.key ?? '';
		updateActiveSection();
		window.addEventListener('scroll', updateActiveSection, { passive: true });
		window.addEventListener('resize', updateActiveSection);
		return () => {
			window.removeEventListener('scroll', updateActiveSection);
			window.removeEventListener('resize', updateActiveSection);
		};
	});

	function scrollToSection(key) {
		activeKey = key;
		document.getElementById(key)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}
</script>

<aside
	class="bg-white border-start border-secondary-subtle d-flex flex-column gap-4 px-3 py-4 me-n4"
	style="min-width: 260px; position: sticky; top: 0; align-self: flex-start;"
>
	<div class="d-flex flex-column gap-2">
		<p class="mb-0 text-uppercase fs-8 fw-semibold" style="letter-spacing: 0.24px;">
			About this {sections[0]?.entityLabel || 'item'}
		</p>
		<nav class="d-flex flex-column gap-1" aria-label="Page sections">
			{#each sections as section (section.key)}
				<button
					onclick={() => scrollToSection(section.key)}
					class="d-flex align-items-center gap-2 text-start border-0 w-100 py-1 px-2 rounded-end-2"
					class:bg-body-tertiary={activeKey === section.key}
					class:bg-transparent={activeKey !== section.key}
					class:border-start={activeKey === section.key}
					class:border-3={activeKey === section.key}
					class:border-primary={activeKey === section.key}
					style={activeKey === section.key ? 'border-left-style: solid !important;' : ''}
					aria-current={activeKey === section.key ? 'true' : undefined}
				>
					{#if section.iconComponent}
						<section.iconComponent
							size={20}
							stroke={1.5}
							class={activeKey === section.key ? 'text-dark' : 'text-body-secondary'}
						/>
					{/if}
					<span
						class="small"
						class:fw-medium={activeKey === section.key}
						class:text-dark={activeKey === section.key}
						class:text-body-secondary={activeKey !== section.key}
					>
						{section.label}
					</span>
				</button>
			{/each}
		</nav>
	</div>

	{#if activity?.createdAt || activity?.updatedAt}
		<div class="d-flex flex-column gap-2">
			<p class="mb-0 text-uppercase fs-8 fw-semibold" style="letter-spacing: 0.24px;">Activity</p>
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