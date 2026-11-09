<script>
	import {
		IconTimelineEventText,
		IconZoomOut,
		IconZoomIn,
		IconChevronLeft,
		IconChevronRight
	} from '@tabler/icons-svelte';
	import TimelinexAxis from './TimelinexAxis.svelte';
	import { OBJECT_PREVIEW_WIDTH } from './timelineUtils.js';
</script>

<div class="d-flex position-sticky top-0 z-2" style="width: fit-content">
	<div
		class="d-flex justify-content-between flex-grow-0 flex-shrink-0 position-sticky start-0 p-2 bg-body-tertiary"
		style="width: {OBJECT_PREVIEW_WIDTH}px;"
	>
		<div class="d-flex align-items-center justify-content-end gap-3 flex-shrink-0">
			<div class="btn-group" role="group" aria-label="Zoom control">
				<button
					type="button"
					class="btn btn-sm btn-secondary border-secondary-subtle"
					aria-label="Zoom out"
					onclick={() =>
						window.dispatchEvent(new CustomEvent('timeline-zoom-out', { detail: 'zoom-out' }))}
					><IconZoomOut size={16} stroke={1.5} /></button
				>
				<button
					type="button"
					class="btn btn-sm btn-secondary border-secondary-subtle"
					onclick={() =>
						window.dispatchEvent(new CustomEvent('timeline-reset', { detail: 'reset' }))}
					>Reset</button
				>
				<button
					type="button"
					class="btn btn-sm btn-secondary border-secondary-subtle"
					aria-label="Zoom in"
					onclick={() =>
						window.dispatchEvent(new CustomEvent('timeline-zoom-in', { detail: 'zoom-in' }))}
					><IconZoomIn size={16} stroke={1.5} /></button
				>
			</div>
			<div class="d-flex align-items-center gap-1">
				<button
					type="button"
					class="btn btn-sm btn-secondary border-secondary-subtle"
					aria-label="Scroll left"
					onclick={() =>
						window.dispatchEvent(
							new CustomEvent('timeline-scroll-left', { detail: 'scroll-left' })
						)}><IconChevronLeft size={16} stroke={1.5} /></button
				>
				<button
					type="button"
					class="btn btn-sm btn-secondary border-secondary-subtle"
					aria-label="Scroll right"
					onclick={() =>
						window.dispatchEvent(
							new CustomEvent('timeline-scroll-right', { detail: 'scroll-right' })
						)}><IconChevronRight size={16} stroke={1.5} /></button
				>
			</div>
		</div>
	</div>
	<div class="col-auto d-flex align-items-end border-bottom bg-body-tertiary">
		<TimelinexAxis />
	</div>
</div>
