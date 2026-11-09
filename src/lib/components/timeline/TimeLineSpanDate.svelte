<script>
	import { getEventTypeColor } from '$lib/config/event-types.js';
	import { getTimelineStoreContext } from './timeline.store.svelte.js';

	const { event, uncertain, approximate, unspecified, valueParsed, position } = $props();
	const timelineStore = getTimelineStoreContext();
	const width = $derived(
		timelineStore.scale(valueParsed.end) - timelineStore.scale(valueParsed.start)
	);
	const tooSmall = $derived(width <= 3);
</script>

<div
	class="wrapper h-100 overflow-visible d-flex align-items-center"
	style="width: {tooSmall ? 0 : width}px;"
>
	<div
		style="--color-type:{getEventTypeColor(event.eventType)};--translateX: {position === 'start' &&
		tooSmall
			? '-100%'
			: '0%'};"
		class="span"
		class:approximate={approximate && !timelineStore.simpleView}
		class:uncertain={uncertain && !timelineStore.simpleView}
		class:unspecified={unspecified && !timelineStore.simpleView}
		class:simpleView={timelineStore.simpleView && (approximate || uncertain || unspecified)}
		class:toosmall={tooSmall}
		class:w-100={!tooSmall}
		class:h-100={!tooSmall}
		class:radius-start={position === 'start'}
		class:radius-end={position === 'end'}
		class:radius-base={!position}
	></div>
</div>

<style>
	.wrapper {
		flex: 0 0 auto;
	}
	.span {
		flex: 0 0 auto;
		background-color: var(--color-type);
		box-sizing: border-box;
		transform: translateX(0%);
	}

	.radius-base {
		border-radius: 3px;
	}
	.radius-end {
		border-top-right-radius: 2px;
		border-bottom-right-radius: 2px;
	}

	.radius-start {
		border-top-left-radius: 2px;
		border-bottom-left-radius: 2px;
	}

	.toosmall {
		transform: translateX(var(--translateX));
		width: 3px;
		height: 100%;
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

	/* .mask-end {
		clip-path: inset(0 0 0 50%);
	}

	.mask-start {
		clip-path: inset(0 50% 0 0);
	} */
</style>
