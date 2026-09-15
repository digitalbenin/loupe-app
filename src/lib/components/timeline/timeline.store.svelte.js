import { getContext, setContext } from 'svelte';
import { ScrollState, watch } from 'runed';
import { OBJECT_PREVIEW_WIDTH, MARGIN, computeTimelineScale } from './timelineUtils';

const KEY = 'timelineStore';

export function createTimelineStoreContext(params) {
	let data = $state(params.data?.() || []);
	let zoom = $state(1);
	let fit = $state(true);
	let selected = $state();
	let selectedModal = $state(false);
	let selectedObject = $state(false);
	let simpleView = $state(true);
	let root = $state();
	let rootScrollLeft = $state(0);
	let rootClientWidth = $state(0);

	const vizViewportWidth = $derived(
		Math.max(0, rootClientWidth - OBJECT_PREVIEW_WIDTH - MARGIN * 2)
	);

	// Domain, zoom/pan range and the date → x scale all come from the shared
	// factory in timelineUtils so the PDF report can produce the exact same
	// mapping without a DOM.
	const scaleState = $derived.by(() =>
		computeTimelineScale({
			linkedEvents: data.flatMap((row) => row?.linkedEvents ?? []),
			vizViewportWidth,
			fit,
			zoom
		})
	);
	const scale = $derived(scaleState.scale);
	const maxRange = $derived(scaleState.maxRange);

	watch(
		() => params.data?.() ?? [],
		(newData) => {
			data = newData;
		}
	);

	const scroll = new ScrollState({
		element: () => root,
		onScroll: (e) => {
			rootScrollLeft = scroll.x;
		}
	});

	watch(
		() => zoom,
		async (curr, prev) => {
			if (prev == null || !root) return;
			const centerContentX = rootScrollLeft + vizViewportWidth / 2;
			const newScrollLeft = centerContentX * (curr / prev) - vizViewportWidth / 2;
			scroll.scrollTo(newScrollLeft, 0);
		}
	);

	const context = {
		// Getters and setters for reactive state
		get data() {
			return data;
		},
		set data(value) {
			data = value;
		},
		get selected() {
			return selected;
		},
		set selected(value) {
			selected = value;
		},
		get selectedModal() {
			return selectedModal;
		},
		set selectedModal(value) {
			selectedModal = value;
		},
		get selectedObject() {
			return selectedObject;
		},
		set selectedObject(value) {
			selectedObject = value;
		},
		get simpleView() {
			return simpleView;
		},
		set simpleView(value) {
			simpleView = value;
		},
		get root() {
			return root;
		},
		set root(value) {
			root = value;
		},
		get rootScrollLeft() {
			return rootScrollLeft;
		},
		set rootScrollLeft(value) {
			rootScrollLeft = value;
		},
		get rootClientWidth() {
			return rootClientWidth;
		},
		set rootClientWidth(value) {
			rootClientWidth = value;
		},
		get zoom() {
			return zoom;
		},
		get vizViewportWidth() {
			return vizViewportWidth;
		},
		get fit() {
			return fit;
		},

		get scale() {
			return scale;
		},

		getObjectEvents(id) {
			return data.find((d) => d.id === id)?.linkedEvents || [];
		},

		increaseZoom() {
			fit = false;
			zoom = zoom * 1.25;
		},
		decreaseZoom() {
			if ((maxRange * zoom) / 1.25 >= vizViewportWidth) {
				fit = false;
				zoom = zoom / 1.25;
			} else {
				fit = true;
				zoom = 1;
			}
		},
		reset() {
			fit = true;
			zoom = 1;
		},
		scrollLeft() {
			const newScrollLeft = rootScrollLeft - 50;
			scroll.scrollTo(newScrollLeft);
		},
		scrollRight() {
			const newScrollLeft = rootScrollLeft + 50;
			scroll.scrollTo(newScrollLeft);
		},
		scrolltoElement(element) {
			const elementLeft = element.offsetLeft;
			const elementWidth = element.offsetWidth;
			const newScrollLeft = elementLeft - vizViewportWidth / 2 + elementWidth / 2;
			scroll.scrollTo(newScrollLeft);
		}
	};

	setContext(KEY, context);
	return context;
}

export function getTimelineStoreContext() {
	return getContext(KEY);
}
