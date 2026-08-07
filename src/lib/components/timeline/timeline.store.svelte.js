import { getContext, setContext } from 'svelte';
import { ScrollState, watch } from 'runed';
import edtf, { parse } from 'edtf';
import { mapEDTF } from '$lib/utils/timeline.js';
import { scaleTime } from 'd3-scale';
import { extent } from 'd3-array';
import { OBJECT_PREVIEW_WIDTH, INTERVAL_OPEN_UNKNOWN, MARGIN } from './timelineUtils';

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
	const min = $derived(
		data
			.map((row) =>
				row.linkedEvents
					.map((event) => {
						if (!event.eventDateEdtf) return null;
						try { return mapEDTF(edtf(event.eventDateEdtf))?.beginOfTheBegin; } catch { return null; }
					})
					.filter(Boolean)
			)
			.flat()
	);
	const max = $derived(
		data
			.map((row) =>
				row.linkedEvents
					.map((event) => {
						if (!event.eventDateEdtf) return null;
						try { return mapEDTF(edtf(event.eventDateEdtf))?.endOfTheEnd; } catch { return null; }
					})
					.filter(Boolean)
			)
			.flat()
	);

	//check domain if just one date with open or unknown start/end
	const domain = $derived(extent([...min, ...max]));
	const hasValidDomain = $derived(domain[0] != null && domain[1] != null);

	const maxRange = $derived.by(() => {
		if (fit) {
			return vizViewportWidth;
		} else {
			const max = vizViewportWidth * zoom;
			return max < vizViewportWidth ? vizViewportWidth : max;
		}
	});
	const range = $derived([0, maxRange]);

	const scaleBackup = $derived(scaleTime().domain(domain).range(range));
	const finalDomain = $derived.by(() => {
		if (!hasValidDomain) {
			return [new Date(), new Date()];
		}
		const span =
			scaleBackup.invert(INTERVAL_OPEN_UNKNOWN).getTime() - scaleBackup.invert(0).getTime();
		return [new Date(domain[0].getTime() - span), new Date(domain[1].getTime() + span)];
	});
	const finalRange = $derived.by(() => {
		if (fit) {
			return [0, vizViewportWidth];
		} else {
			const max = range[1] + 2 * INTERVAL_OPEN_UNKNOWN;
			const contentWidth = rootClientWidth - OBJECT_PREVIEW_WIDTH;
			return [0, max < vizViewportWidth ? vizViewportWidth : max];
		}
	});
	const scale = $derived(scaleTime().domain(finalDomain).range(finalRange).nice());

	watch(() => params.data?.() ?? [], (newData) => {
		data = newData;
	});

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
			return data.find(d => d.id === id)?.linkedEvents || [];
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
