<script>
	import { getEventTypeColor } from '$lib/config/event-types.js';
	import { getTimelineStoreContext } from './timeline.store.svelte.js';

	const { event, uncertain, approximate, unspecified, valueParsed, position } = $props();
	const timelineStore = getTimelineStoreContext();
	const width = $derived(
		timelineStore.scale(valueParsed.end) - timelineStore.scale(valueParsed.start)
	);
	const tooSmall = $derived(width <= 1);
</script>

<div class="wrapper h-100 overflow-visible d-flex align-items-center" style="width: {width}px;">
	<div
		style="--color-type:{getEventTypeColor(event.eventType)};"
		class="span overflow-visible"
		class:approximate={approximate && !timelineStore.simpleView}
		class:uncertain={uncertain && !timelineStore.simpleView}
		class:unspecified={unspecified && !timelineStore.simpleView}
		class:simpleView={timelineStore.simpleView && (approximate || uncertain || unspecified)}
		class:toosmall={tooSmall}
		class:w-100={!tooSmall}
		class:h-100={!tooSmall}
		class:mask-start={position === 'start' && tooSmall}
		class:mask-end={position === 'end' && tooSmall}
	></div>
</div>

<style>
	.wrapper {
		flex: 0 0 auto;
	}
	.span {
		flex: 0 0 auto;
		border-radius: 0%;
		background-color: var(--color-type);
		box-sizing: border-box;
		transform: translateX(0%);
		transition:
			border-radius 0.2s ease,
			width 0.2s ease,
			transform 0.2s ease;
	}

	.toosmall {
		border-radius: 50%;
		transform: translateX(-50%);
		width: 10px;
		height: 10px;
	}

	.approximate {
		background-color: rgb(from var(--color-type) r g b / 0.5) !important;
		border: 1px solid var(--color-type);
	}
	.uncertain {
		background-color: var(--color-type) !important;
		filter: blur(2px);
	}
	.unspecified {
		border: 1px solid var(--color-type);
		background: repeating-linear-gradient(
			to right,
			var(--color-type),
			var(--color-type) 5px,
			white 5px,
			white 10px
		) !important;
	}

	.simpleView {
		background-color: rgb(from var(--color-type) r g b / 0.5) !important;
		border: 1px solid var(--color-type);
	}

	.mask-end {
		clip-path: inset(0 0 0 50%);
	}

	.mask-start {
		clip-path: inset(0 50% 0 0);
	}
</style>
